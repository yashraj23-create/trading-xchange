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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final EnumSet<OrderStatus> ACTIVE_STATUSES = EnumSet.of(OrderStatus.OPEN, OrderStatus.PARTIALLY_FILLED);
    private static final BigDecimal MIN_LIMIT_PRICE = new BigDecimal("0.01");
    private static final BigDecimal MARKET_BUY_MULTIPLIER = new BigDecimal("1.05");
    private static final BigDecimal MARKET_SELL_MULTIPLIER = new BigDecimal("0.95");

    private final OrderRepo orderRepo;
    private final StockRepo stockRepo;
    private final WalletRepo walletRepo;
    private final PortfolioRepo portfolioRepo;
    private final TradeRepo tradeRepo;
    private final OrderMapper orderMapper;
    private final PositionLedger positionLedger;
    private final TradingSession tradingSession;
    private final Clock tradingClock;
    private final ApplicationEventPublisher eventPublisher;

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

    public record MarketDepthChanged(UUID stockId) {}

    public record PriceLevel(BigDecimal price, BigInteger quantity) {}

    public record MarketDepth(UUID stockId, List<PriceLevel> bids, List<PriceLevel> asks,
                              BigDecimal bestBid, BigDecimal bestAsk, BigDecimal spread) {}

    @Transactional
    public MarketDepth marketDepth(UUID stockId, int depth) {
        if (depth < 1 || depth > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Depth must be between 1 and 100");
        }
        // Hold both locks to read user orders and the committed bot snapshot together.
        lockMatching(stockId);
        lockStock(stockId);
        Map<BigDecimal, BigInteger> bids = new TreeMap<>(Comparator.reverseOrder());
        Map<BigDecimal, BigInteger> asks = new TreeMap<>();
        for (Order order : activeOrders(stockId)) {
            if (order.getOrderType() == OrderType.LIMIT && order.getRemainingQty() > 0) {
                var side = order.getSide() == OrderSide.BUY ? bids : asks;
                side.merge(order.getPrice(), BigInteger.valueOf(order.getRemainingQty()), BigInteger::add);
            }
        }
        BotState state = botStates.get(stockId);
        if (state != null) {
            for (BotOrder order : state.resting()) {
                var side = order.side() == OrderSide.BUY ? bids : asks;
                side.merge(order.price(), BigInteger.valueOf(order.remaining()), BigInteger::add);
            }
        }
        var bidLevels = priceLevels(bids, depth);
        var askLevels = priceLevels(asks, depth);
        BigDecimal bestBid = bidLevels.isEmpty() ? null : bidLevels.getFirst().price();
        BigDecimal bestAsk = askLevels.isEmpty() ? null : askLevels.getFirst().price();
        BigDecimal spread = bestBid == null || bestAsk == null ? null : bestAsk.subtract(bestBid);
        return new MarketDepth(stockId, bidLevels, askLevels, bestBid, bestAsk, spread);
    }

    private static List<PriceLevel> priceLevels(Map<BigDecimal, BigInteger> side, int depth) {
        return side.entrySet().stream().limit(depth)
                .map(level -> new PriceLevel(level.getKey(), level.getValue()))
                .toList();
    }

    @Transactional
    public BotSubmission submitBotOrder(PlaceOrderRequest request, UUID key) {
        return admit(request, key, null, true).bot();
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
        return admit(request, idempotencyKey, user, false).user();
    }

    @Transactional
    public Submission placeLimitOrder(CreateOrderRequest request, UUID key, User user) {
        var submission = new PlaceOrderRequest(request.getStockId(), request.getSide(), request.getOrderType(),
                request.getQuantity(), request.getPrice());
        return admit(submission, key == null ? UUID.randomUUID() : key, user, true).user();
    }

    private record Admission(Submission user, BotSubmission bot) {}

    private Admission admit(PlaceOrderRequest request, UUID key, User user, boolean limitOnly) {
        validateSubmission(request, key, limitOnly);
        lockMatching(request.stockId());
        Stock stock = lockStock(request.stockId());
        boolean simulator = user == null;

        if (simulator) {
            request = new PlaceOrderRequest(request.stockId(), request.side(), request.orderType(),
                    request.quantity(), request.price().setScale(4));
            BotState state = botStates.get(stock.getId());
            if (state != null) {
                BotReceipt receipt = state.recent().get(key);
                if (receipt != null) {
                    if (!receipt.request().equals(request)) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "Simulator key already used for another order");
                    }
                    return new Admission(null, receipt.submission());
                }
                if (state.resting().stream().anyMatch(order -> order.key().equals(key))) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Simulator order is already resting");
                }
            }
        } else {
            var previous = orderRepo.findByUserIdAndIdempotencyKey(user.getId(), key);
            if (previous.isPresent()) {
                return new Admission(replaySubmission(previous.get(), request), null);
            }
        }

        if (!tradingSession.isOpenAt(tradingClock.instant())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Market is closed. Trading is available from %s to %s IST."
                            .formatted(tradingSession.opensAt(), tradingSession.closesAt()));
        }
        BigDecimal price = validateInstrument(request, stock);
        Order incoming = Order.builder().user(user).stock(stock).side(request.side())
                .orderType(request.orderType()).price(price).quantity(request.quantity())
                .remainingQty(request.quantity()).status(OrderStatus.OPEN).idempotencyKey(key).build();
        Submission result = matchOrder(incoming, activeOrders(stock.getId()), request);
        return simulator ? new Admission(null, new BotSubmission(key, incoming.getRemainingQty(), incoming.getStatus()))
                : new Admission(result, null);
    }

    private BigDecimal validateInstrument(PlaceOrderRequest request, Stock stock) {
        if (!Stock.TradingStatus.ACTIVE.name().equals(stock.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock is not tradable");
        }
        if (request.quantity() % stock.getLotSize() != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be a multiple of the instrument lot size");
        }
        if (request.quantity() > stock.getMaxOrderQuantity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order quantity exceeds the instrument maximum");
        }
        BigDecimal price = request.orderType() == OrderType.LIMIT
                ? request.price().setScale(4) : marketProtectionPrice(stock, request.side());
        if (request.orderType() == OrderType.LIMIT && price.remainder(stock.getTickSize()).signum() != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Limit price must be a multiple of the instrument tick size");
        }
        if (notional(price, request.quantity()).compareTo(stock.getMaxOrderNotional()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order value exceeds the instrument maximum");
        }
        return price;
    }

    public record Submission(OrderResponse order, boolean replayed) {}
    public record OrderHistory(List<OrderResponse> orders, boolean hasNext) {}

    @Transactional(readOnly = true)
    public OrderHistory listOrders(User user, boolean openOnly, int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid order history page or size");
        }
        var pageable = PageRequest.of(page, size);
        var orders = openOnly
                ? orderRepo.findByUserIdAndStatusInOrderByCreatedAtDescIdDesc(user.getId(), ACTIVE_STATUSES, pageable)
                : orderRepo.findByUserIdOrderByCreatedAtDescIdDesc(user.getId(), pageable);
        return new OrderHistory(orders.map(orderMapper::toResponse).getContent(), orders.hasNext());
    }

    @Transactional(readOnly = true)
    public BigDecimal reservedCash(User user) {
        return orderRepo.findReservedCash(user.getId(), OrderSide.BUY, ACTIVE_STATUSES).orElse(BigDecimal.ZERO);
    }

    private Submission replaySubmission(Order order, PlaceOrderRequest request) {
        if (!order.getStock().getId().equals(request.stockId())
                || order.getSide() != request.side() || order.getOrderType() != request.orderType()
                || !order.getQuantity().equals(request.quantity())
                || (request.orderType() == OrderType.LIMIT && order.getPrice().compareTo(request.price()) != 0)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency key already used for another order");
        }
        return new Submission(orderMapper.toResponse(order), true);
    }

    private Submission matchOrder(Order incoming, List<Order> active, PlaceOrderRequest request) {
        // Rebuild under the stock lock and capture any crossing orders stored before matching was enabled.
        OrderBook book = new OrderBook();
        Map<String, Order> ordersById = new HashMap<>();
        List<com.example.demo.matching.Trade> fills = new ArrayList<>();
        List<Order> cancelled = new ArrayList<>();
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
                collectMatches(book, order, orderId, fills, cancelled);
            }
        }

        Instant acceptedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
        if (!resting.isEmpty() && !acceptedAt.isAfter(resting.getLast().getCreatedAt())) {
            acceptedAt = resting.getLast().getCreatedAt().plus(1, ChronoUnit.MICROS);
        }
        incoming.setCreatedAt(acceptedAt);
        String incomingBookId = "incoming";
        ordersById.put(incomingBookId, incoming);
        collectMatches(book, incoming, incomingBookId, fills, cancelled);

        // Wallet locks are acquired in a consistent order across all stocks.
        TreeSet<UUID> walletOwners = new TreeSet<>();
        UUID userId = simulator ? null : incoming.getUser().getId();
        if (!simulator) {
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
        for (Order order : cancelled) {
            if (order.getSide() == OrderSide.BUY) {
                walletOwners.add(order.getUser().getId());
            }
        }
        Map<UUID, Wallet> wallets = new HashMap<>();
        for (UUID owner : walletOwners) {
            wallets.put(owner, lockWallet(owner));
        }
        if (!simulator) {
            var previous = orderRepo.findByUserIdAndIdempotencyKey(userId, incoming.getIdempotencyKey());
            if (previous.isPresent()) {
                return replaySubmission(previous.get(), request);
            }
        }

        if (!simulator) {
            if (incoming.getSide() == OrderSide.BUY) {
                reserveCash(wallets.get(userId), notional(incoming.getPrice(), incoming.getQuantity()));
            } else {
                verifyAvailableShares(incoming);
            }
            orderRepo.save(incoming);
            if (incoming.getSide() == OrderSide.SELL) {
                positionLedger.reserve(incoming);
            }
        }

        for (var fill : fills) {
            Order buy = ordersById.get(fill.buyOrderId);
            Order sell = ordersById.get(fill.sellOrderId);
            settle(buy, sell, fill.price, fill.quantity, wallets);
        }
        for (Order order : cancelled) {
            cancelRemaining(order, wallets.get(order.getUser().getId()));
        }
        if (simulator || state != null) {
            publishBotState(stockId, ordersById, simulator ? incoming : null, request, state);
        }
        if (!fills.isEmpty() || !cancelled.isEmpty()
                || (incoming.getOrderType() == OrderType.LIMIT && ACTIVE_STATUSES.contains(incoming.getStatus()))) {
            notifyDepthAfterCommit(stockId);
        }
        return simulator ? null : new Submission(orderMapper.toResponse(incoming), false);
    }

    private void collectMatches(OrderBook book, Order order, String id,
                                List<com.example.demo.matching.Trade> fills, List<Order> cancelled) {
        var bookOrder = toMatchingOrder(order, id);
        fills.addAll(book.submit(bookOrder));
        if (bookOrder.getStatus() == com.example.demo.matching.Order.Status.CANCELLED) {
            cancelled.add(order);
        }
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
        publishAfterCommit(stockId, new BotState(resting, recent));
    }

    private void notifyDepthAfterCommit(UUID stockId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                eventPublisher.publishEvent(new MarketDepthChanged(stockId));
            }
        });
    }

    private void publishAfterCommit(UUID stockId, BotState next) {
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

    private void validateSubmission(PlaceOrderRequest request, UUID idempotencyKey, boolean limitOnly) {
        if (request == null || request.stockId() == null || request.side() == null || request.orderType() == null
                || request.quantity() == null || request.quantity() <= 0 || idempotencyKey == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a stock ID, side, type, positive quantity and idempotency key");
        }
        if (limitOnly && request.orderType() != OrderType.LIMIT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This endpoint accepts limit orders only");
        }
        if (request.orderType() == OrderType.LIMIT && (request.price() == null
                || request.price().compareTo(MIN_LIMIT_PRICE) < 0 || request.price().stripTrailingZeros().scale() > 4)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Limit price must be at least 0.01 with up to four decimal places");
        }
        if (request.orderType() == OrderType.MARKET && request.price() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Omit price for a market order");
        }
    }

    public record StatusChange(UUID stockId, Stock.TradingStatus status, int cancelledOrders, int cancelledBotOrders) {}

    @Transactional
    public StatusChange changeTradingStatus(UUID stockId, Stock.TradingStatus status) {
        lockMatching(stockId);
        Stock stock = lockStock(stockId);
        List<Order> open = status == Stock.TradingStatus.ACTIVE ? List.of() : activeOrders(stockId);
        Map<UUID, Wallet> wallets = new HashMap<>();
        open.stream().filter(order -> order.getSide() == OrderSide.BUY)
                .map(order -> order.getUser().getId()).distinct().sorted()
                .forEach(owner -> wallets.put(owner, lockWallet(owner)));
        for (Order order : open) {
            cancelRemaining(order, wallets.get(order.getUser().getId()));
        }

        BotState state = botStates.get(stockId);
        int cancelledBots = 0;
        if (status != Stock.TradingStatus.ACTIVE && state != null && !state.resting().isEmpty()) {
            Map<UUID, BotReceipt> receipts = new LinkedHashMap<>(state.recent());
            for (BotOrder bot : state.resting()) {
                receipts.computeIfPresent(bot.key(), (key, receipt) -> new BotReceipt(receipt.request(),
                        new BotSubmission(key, bot.remaining(), OrderStatus.CANCELLED)));
            }
            cancelledBots = state.resting().size();
            publishAfterCommit(stockId, new BotState(List.of(), receipts));
        }
        stock.setStatus(status.name());
        if (!open.isEmpty() || cancelledBots > 0) {
            notifyDepthAfterCommit(stockId);
        }
        return new StatusChange(stockId, status, open.size(), cancelledBots);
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
        Wallet wallet = order.getSide() == OrderSide.BUY ? lockWallet(user.getId()) : null;
        cancelRemaining(order, wallet);
        notifyDepthAfterCommit(stockId);
        return orderMapper.toResponse(order);
    }

    private void cancelRemaining(Order order, Wallet wallet) {
        if (order.getSide() == OrderSide.BUY) {
            wallet.setBalance(wallet.getBalance().add(notional(order.getPrice(), order.getRemainingQty())));
        } else {
            positionLedger.release(order);
        }
        order.setStatus(OrderStatus.CANCELLED);
    }

    private void verifyAvailableShares(Order order) {
        var balance = positionLedger.balance(order.getUser().getId(), order.getStock().getId());
        if (order.getQuantity() > balance.available()) {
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
        Trade trade = Trade.builder().buyOrder(buyerUser == null ? null : buy)
                .sellOrder(sellerUser == null ? null : sell).stock(stock).buyer(buyerUser).seller(sellerUser)
                .price(price).quantity(quantity).tradeTime(Instant.now()).build();
        tradeRepo.save(trade);
        positionLedger.settle(trade);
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
                stockId, ACTIVE_STATUSES);
    }

    private com.example.demo.matching.Order toMatchingOrder(Order order, String orderId) {
        return new com.example.demo.matching.Order(orderId,
                com.example.demo.matching.Order.Side.valueOf(order.getSide().name()),
                com.example.demo.matching.Order.Type.valueOf(order.getOrderType().name()),
                order.getPrice(), order.getRemainingQty(), order.getCreatedAt(),
                order.getUser() == null ? null : order.getUser().getId());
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
}
