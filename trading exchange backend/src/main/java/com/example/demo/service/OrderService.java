package com.example.demo.service;

import com.example.demo.Mapper.OrderMapper;
import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.PortfolioRepo;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.TradeRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.dto.CreateOrderRequest;
import com.example.demo.dto.OrderResponse;
import com.example.demo.dto.PlaceOrderRequest;
import com.example.demo.entity.Order;
import com.example.demo.entity.OrderSide;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.OrderType;
import com.example.demo.entity.Portfolio;
import com.example.demo.entity.Stock;
import com.example.demo.entity.Trade;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import com.example.demo.matching.OrderBook;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final BigDecimal MIN_LIMIT_PRICE = new BigDecimal("0.01");
    private static final BigDecimal MAX_NOTIONAL_EXCLUSIVE = new BigDecimal("1000000000000000");
    private static final BigDecimal MARKET_BUY_MULTIPLIER = new BigDecimal("1.05");
    private static final BigDecimal MARKET_SELL_MULTIPLIER = new BigDecimal("0.95");

    private final OrderRepo orderRepo;
    private final StockRepo stockRepo;
    private final WalletRepo walletRepo;
    private final PortfolioRepo portfolioRepo;
    private final TradeRepo tradeRepo;
    private final OrderMapper orderMapper;

    private static final int MAX_RESTING_BOTS = 1_000;
    private static final int MAX_RECENT_BOTS = 4_096;
    private final Map<UUID, BotState> botStates = new ConcurrentHashMap<>();
    private final List<ReentrantLock> matchingLocks = IntStream.range(0, 256)
            .mapToObj(index -> new ReentrantLock()).toList();

    private record BotState(List<BotOrder> resting, Map<UUID, BotReceipt> recent) {}
    private record BotReceipt(PlaceOrderRequest request, BotSubmission submission) {}
    private record BotOrder(UUID key, OrderSide side, BigDecimal price, long quantity,
                            long remaining, Instant createdAt) {
        Order restore(Stock stock) {
            return Order.builder().idempotencyKey(key).stock(stock).side(side).price(price)
                    .quantity(quantity).remainingQty(remaining).createdAt(createdAt)
                    .orderType(OrderType.LIMIT).build();
        }

        static BotOrder snapshot(Order order) {
            return new BotOrder(order.getIdempotencyKey(), order.getSide(), order.getPrice(),
                    order.getQuantity(), order.getRemainingQty(), order.getCreatedAt());
        }
    }

    public record BotSubmission(UUID requestId, long remainingQuantity, OrderStatus status) {}

    @Transactional
    public BotSubmission submitBotOrder(PlaceOrderRequest request, UUID key) {
        validateSubmission(request, key);
        if (request.orderType() != OrderType.LIMIT
                || notional(request.price(), request.quantity()).compareTo(MAX_NOTIONAL_EXCLUSIVE) >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a supported limit order");
        }
        lockMatching(request.stockId());
        Stock stock = lockStock(request.stockId());
        if (!"ACTIVE".equalsIgnoreCase(stock.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock is not tradable");
        }
        BotState state = botStates.getOrDefault(stock.getId(), new BotState(List.of(), Map.of()));
        BotReceipt receipt = state.recent().get(key);
        if (receipt != null) {
            if (!receipt.request().equals(request)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Simulator key already used for another order");
            }
            return receipt.submission();
        }
        if (state.resting().stream().anyMatch(order -> order.key().equals(key))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Simulator order is already resting");
        }
        Order incoming = Order.builder().stock(stock).side(request.side()).orderType(OrderType.LIMIT)
                .idempotencyKey(key).price(request.price().setScale(4)).quantity(request.quantity())
                .remainingQty(request.quantity()).status(OrderStatus.OPEN).build();
        matchLimitOrder(incoming, activeOrders(stock.getId()), request);
        return new BotSubmission(key, incoming.getRemainingQty(), incoming.getStatus());
    }

    private void lockMatching(UUID stockId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        ReentrantLock lock = matchingLocks.get(Math.floorMod(stockId.hashCode(), matchingLocks.size()));
        lock.lock();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                lock.unlock();
            }
        });
    }

    @Transactional
    public Submission submitOrder(PlaceOrderRequest request, UUID idempotencyKey, User user) {
        validateSubmission(request, idempotencyKey);
        lockMatching(request.stockId());
        Stock stock = lockStock(request.stockId());

        var previous = orderRepo.findByUserIdAndIdempotencyKey(user.getId(), idempotencyKey);
        if (previous.isPresent()) {
            return replaySubmission(previous.get(), request);
        }

        if (!"ACTIVE".equalsIgnoreCase(stock.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock is not tradable");
        }
        BigDecimal price = request.orderType() == OrderType.LIMIT
                ? request.price().setScale(4) : marketProtectionPrice(stock, request.side());
        BigDecimal value = notional(price, request.quantity());
        if (value.compareTo(MAX_NOTIONAL_EXCLUSIVE) >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order value exceeds the supported maximum");
        }

        Order order = Order.builder().user(user).stock(stock).side(request.side())
                .orderType(request.orderType()).price(price).quantity(request.quantity())
                .remainingQty(request.quantity()).status(OrderStatus.OPEN)
                .createdAt(Instant.now().truncatedTo(ChronoUnit.MICROS)).idempotencyKey(idempotencyKey)
                .build();
        if (request.orderType() == OrderType.LIMIT) {
            return matchLimitOrder(order, activeOrders(stock.getId()), request);
        }

        Wallet wallet = lockWallet(user.getId());
        previous = orderRepo.findByUserIdAndIdempotencyKey(user.getId(), idempotencyKey);
        if (previous.isPresent()) {
            return replaySubmission(previous.get(), request);
        }
        if (order.getSide() == OrderSide.BUY) {
            reserveCash(wallet, value);
        } else {
            verifyAvailableShares(order, activeOrders(stock.getId()));
        }
        return new Submission(orderMapper.toResponse(orderRepo.save(order)), false);
    }

    public record Submission(OrderResponse order, boolean replayed) {}

    private Submission replaySubmission(Order order, PlaceOrderRequest request) {
        if (!order.getStock().getId().equals(request.stockId())
                || order.getSide() != request.side() || order.getOrderType() != request.orderType()
                || !order.getQuantity().equals(request.quantity())
                || (request.orderType() == OrderType.LIMIT && order.getPrice().compareTo(request.price()) != 0)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency key already used for another order");
        }
        return new Submission(orderMapper.toResponse(order), true);
    }

    @Transactional
    public OrderResponse placeLimitOrder(CreateOrderRequest request, User user) {
        validateLimitOrder(request);
        lockMatching(request.getStockId());
        Stock stock = lockStock(request.getStockId());
        List<Order> active = activeOrders(stock.getId());

        Order incoming = orderMapper.toEntity(request);
        incoming.setStock(stock);
        incoming.setUser(user);
        incoming.setRemainingQty(request.getQuantity());
        incoming.setStatus(OrderStatus.OPEN);
        return matchLimitOrder(incoming, active, null).order();
    }

    private Submission matchLimitOrder(Order incoming, List<Order> active, PlaceOrderRequest request) {
        // Rebuild under the stock lock and capture any crossing orders stored before matching was enabled.
        OrderBook book = new OrderBook();
        Map<String, Order> ordersById = new HashMap<>();
        List<com.example.demo.matching.Trade> fills = new ArrayList<>();
        UUID stockId = incoming.getStock().getId();
        boolean simulator = incoming.getUser() == null;
        BotState state = botStates.get(stockId);
        List<Order> resting = active;
        if (state != null && !state.resting().isEmpty()) {
            resting = new ArrayList<>(active);
            for (BotOrder order : state.resting()) {
                resting.add(order.restore(incoming.getStock()));
            }
            resting.sort(Comparator.comparing(Order::getCreatedAt).thenComparing(OrderService::bookId));
        }
        for (Order order : resting) {
            if (order.getOrderType() == OrderType.LIMIT) {
                String orderId = bookId(order);
                ordersById.put(orderId, order);
                fills.addAll(book.submit(toMatchingOrder(order, orderId)));
            }
        }

        Instant acceptedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
        if (!resting.isEmpty() && !acceptedAt.isAfter(resting.getLast().getCreatedAt())) {
            acceptedAt = resting.getLast().getCreatedAt().plus(1, ChronoUnit.MICROS);
        }
        incoming.setCreatedAt(acceptedAt);
        String incomingBookId = "incoming";
        ordersById.put(incomingBookId, incoming);
        fills.addAll(book.submit(toMatchingOrder(incoming, incomingBookId)));

        // Wallet locks are acquired in a consistent order across all stocks.
        TreeSet<UUID> walletOwners = new TreeSet<>();
        UUID userId = simulator ? null : incoming.getUser().getId();
        if (!simulator && (incoming.getSide() == OrderSide.BUY || request != null)) {
            walletOwners.add(userId);
        }
        for (var fill : fills) {
            User buyer = ordersById.get(fill.buyOrderId).getUser();
            User seller = ordersById.get(fill.sellOrderId).getUser();
            if (buyer != null) {
                walletOwners.add(buyer.getId());
            }
            if (seller != null) {
                walletOwners.add(seller.getId());
            }
        }
        Map<UUID, Wallet> wallets = new HashMap<>();
        for (UUID owner : walletOwners) {
            wallets.put(owner, lockWallet(owner));
        }
        if (!simulator && request != null) {
            var previous = orderRepo.findByUserIdAndIdempotencyKey(userId, incoming.getIdempotencyKey());
            if (previous.isPresent()) {
                return replaySubmission(previous.get(), request);
            }
        }

        if (!simulator) {
            if (incoming.getSide() == OrderSide.BUY) {
                reserveCash(wallets.get(userId), notional(incoming.getPrice(), incoming.getQuantity()));
            } else {
                verifyAvailableShares(incoming, active);
            }
            orderRepo.save(incoming);
        }

        for (var fill : fills) {
            Order buy = ordersById.get(fill.buyOrderId);
            Order sell = ordersById.get(fill.sellOrderId);
            if (buy.getUser() != null && sell.getUser() != null
                    && buy.getUser().getId().equals(sell.getUser().getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Self-trades are prohibited");
            }
            settle(buy, sell, fill.price, fill.quantity, wallets);
        }
        if (simulator || state != null) {
            publishBotState(stockId, ordersById, simulator ? incoming : null, request, state);
        }
        return simulator ? null : new Submission(orderMapper.toResponse(incoming), false);
    }

    private static String bookId(Order order) {
        return order.getUser() == null ? "simulator:" + order.getIdempotencyKey() : order.getId().toString();
    }

    private void publishBotState(UUID stockId, Map<String, Order> orders, Order incoming,
                                 PlaceOrderRequest request, BotState previous) {
        var resting = orders.values().stream()
                .filter(order -> order.getUser() == null && order.getRemainingQty() > 0)
                .map(BotOrder::snapshot)
                .toList();
        if (resting.size() > MAX_RESTING_BOTS) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Simulator resting order limit reached");
        }
        Map<UUID, BotReceipt> recent = new LinkedHashMap<>();
        if (previous != null) {
            recent.putAll(previous.recent());
        }
        if (incoming != null) {
            UUID key = incoming.getIdempotencyKey();
            recent.put(key, new BotReceipt(request,
                    new BotSubmission(key, incoming.getRemainingQty(), incoming.getStatus())));
            if (recent.size() > MAX_RECENT_BOTS) {
                recent.remove(recent.keySet().iterator().next());
            }
        }
        BotState next = new BotState(resting, recent);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                botStates.put(stockId, next);
            }
        });
    }

    private void reserveCash(Wallet wallet, BigDecimal amount) {
        if (wallet.getBalance().compareTo(amount) < 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient available cash");
        }
        wallet.setBalance(wallet.getBalance().subtract(amount));
    }

    private BigDecimal marketProtectionPrice(Stock stock, OrderSide side) {
        BigDecimal reference = stock.getCurrentPrice();
        if (reference == null || reference.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No valid market reference price");
        }
        BigDecimal price = side == OrderSide.BUY
                ? reference.multiply(MARKET_BUY_MULTIPLIER).setScale(4, RoundingMode.CEILING)
                : reference.multiply(MARKET_SELL_MULTIPLIER).setScale(4, RoundingMode.FLOOR);
        if (price.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Market protection price is below supported precision");
        }
        return price;
    }

    private void validateSubmission(PlaceOrderRequest request, UUID idempotencyKey) {
        if (request == null || request.stockId() == null || request.side() == null || request.orderType() == null
                || request.quantity() == null || request.quantity() <= 0 || idempotencyKey == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a stock ID, side, type, positive quantity and idempotency key");
        }
        if (request.orderType() == OrderType.LIMIT && (request.price() == null
                || request.price().compareTo(MIN_LIMIT_PRICE) < 0 || request.price().stripTrailingZeros().scale() > 4)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Limit price must be at least 0.01 with up to four decimal places");
        }
        if (request.orderType() == OrderType.MARKET && request.price() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Omit price for a market order");
        }
    }

    @Transactional
    public OrderResponse cancelOrder(UUID orderId, User user) {
        UUID stockId = orderRepo.findOwnedStockId(orderId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        lockStock(stockId);
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if (order.getStatus() == OrderStatus.CANCELLED) {
            return orderMapper.toResponse(order);
        }
        if (order.getStatus() == OrderStatus.FILLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Filled orders cannot be canceled");
        }
        if (order.getSide() == OrderSide.BUY) {
            Wallet wallet = lockWallet(user.getId());
            wallet.setBalance(wallet.getBalance().add(notional(order.getPrice(), order.getRemainingQty())));
        }
        // Cancelled sell orders are excluded from the active-share hold calculation.
        order.setStatus(OrderStatus.CANCELLED);
        return orderMapper.toResponse(order);
    }

    private void verifyAvailableShares(Order order, List<Order> active) {
        UUID owner = order.getUser().getId();
        long held = active.stream()
                .filter(existing -> existing.getSide() == OrderSide.SELL && existing.getUser().getId().equals(owner))
                .mapToLong(Order::getRemainingQty)
                .sum();
        long owned = portfolioRepo.findByUserIdAndStockId(owner, order.getStock().getId())
                .map(Portfolio::getQuantity).orElse(0L);
        if (order.getQuantity() > owned - held) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient available shares");
        }
    }

    private void settle(Order buy, Order sell, BigDecimal price, long quantity, Map<UUID, Wallet> wallets) {
        BigDecimal proceeds = notional(price, quantity);
        User buyerUser = buy.getUser();
        User sellerUser = sell.getUser();
        Stock stock = buy.getStock();
        if (buyerUser != null) {
            Wallet wallet = wallets.get(buyerUser.getId());
            BigDecimal priceImprovement = notional(buy.getPrice(), quantity).subtract(proceeds);
            wallet.setBalance(wallet.getBalance().add(priceImprovement));
            creditShares(buyerUser, stock, quantity, proceeds);
        }
        if (sellerUser != null) {
            Wallet wallet = wallets.get(sellerUser.getId());
            wallet.setBalance(wallet.getBalance().add(proceeds));
            Portfolio seller = portfolioRepo.findByUserIdAndStockId(sellerUser.getId(), stock.getId())
                    .orElseThrow(() -> new IllegalStateException("Seller portfolio is missing"));
            if (seller.getQuantity() < quantity) {
                throw new IllegalStateException("Seller holdings are below the reserved quantity");
            }
            seller.setQuantity(seller.getQuantity() - quantity);
        }

        applyFill(buy, quantity);
        applyFill(sell, quantity);
        stock.setCurrentPrice(price);
        tradeRepo.save(Trade.builder().buyOrder(buyerUser == null ? null : buy)
                .sellOrder(sellerUser == null ? null : sell).stock(stock).buyer(buyerUser).seller(sellerUser)
                .price(price).quantity(quantity).tradeTime(Instant.now()).build());
    }

    private void creditShares(User user, Stock stock, long quantity, BigDecimal proceeds) {
        Portfolio buyer = portfolioRepo.findByUserIdAndStockId(user.getId(), stock.getId())
                .orElseGet(() -> Portfolio.builder().user(user).stock(stock)
                        .quantity(0L).averageBuyPrice(BigDecimal.ZERO).build());
        long newQuantity = Math.addExact(buyer.getQuantity(), quantity);
        BigDecimal existingCost = buyer.getAverageBuyPrice() == null ? BigDecimal.ZERO
                : notional(buyer.getAverageBuyPrice(), buyer.getQuantity());
        buyer.setAverageBuyPrice(existingCost.add(proceeds)
                .divide(BigDecimal.valueOf(newQuantity), 4, RoundingMode.HALF_UP));
        buyer.setQuantity(newQuantity);
        portfolioRepo.save(buyer);
    }

    private void applyFill(Order order, long quantity) {
        long remaining = order.getRemainingQty() - quantity;
        order.setRemainingQty(remaining);
        order.setStatus(remaining == 0 ? OrderStatus.FILLED : OrderStatus.PARTIALLY_FILLED);
    }

    private List<Order> activeOrders(UUID stockId) {
        return orderRepo.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(
                stockId, EnumSet.of(OrderStatus.OPEN, OrderStatus.PARTIALLY_FILLED));
    }

    private com.example.demo.matching.Order toMatchingOrder(Order order, String orderId) {
        return new com.example.demo.matching.Order(orderId,
                com.example.demo.matching.Order.Side.valueOf(order.getSide().name()),
                com.example.demo.matching.Order.Type.LIMIT,
                order.getPrice(), order.getRemainingQty(), order.getCreatedAt());
    }

    private Stock lockStock(UUID stockId) {
        return stockRepo.findForUpdate(stockId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock not found"));
    }

    private Wallet lockWallet(UUID owner) {
        return walletRepo.findForUpdate(owner)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Wallet not found"));
    }

    private BigDecimal notional(BigDecimal price, long quantity) {
        return price.multiply(BigDecimal.valueOf(quantity));
    }

    private void validateLimitOrder(CreateOrderRequest request) {
        if (request == null || request.getStockId() == null || request.getSide() == null
                || request.getOrderType() != OrderType.LIMIT || request.getQuantity() == null
                || request.getQuantity() <= 0 || request.getPrice() == null
                || request.getPrice().compareTo(new BigDecimal("0.01")) < 0
                || request.getPrice().stripTrailingZeros().scale() > 4
                || notional(request.getPrice(), request.getQuantity()).compareTo(new BigDecimal("1000000000000000")) >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provide a stock, side, positive quantity and valid limit price with up to four decimal places");
        }
    }
}
