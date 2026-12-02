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
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;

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

    @Transactional
    public Submission submitOrder(PlaceOrderRequest request, UUID idempotencyKey, User user) {
        validateSubmission(request, idempotencyKey);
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
        for (Order order : active) {
            if (order.getOrderType() == OrderType.LIMIT) {
                String orderId = order.getId().toString();
                ordersById.put(orderId, order);
                fills.addAll(book.submit(toMatchingOrder(order, orderId)));
            }
        }

        Instant acceptedAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
        if (!active.isEmpty() && !acceptedAt.isAfter(active.getLast().getCreatedAt())) {
            acceptedAt = active.getLast().getCreatedAt().plus(1, ChronoUnit.MICROS);
        }
        incoming.setCreatedAt(acceptedAt);
        String incomingBookId = "incoming";
        ordersById.put(incomingBookId, incoming);
        fills.addAll(book.submit(toMatchingOrder(incoming, incomingBookId)));

        // Wallet locks are acquired in a consistent order across all stocks.
        TreeSet<UUID> walletOwners = new TreeSet<>();
        UUID userId = incoming.getUser().getId();
        if (incoming.getSide() == OrderSide.BUY || request != null) {
            walletOwners.add(userId);
        }
        for (var fill : fills) {
            UUID buyerId = ordersById.get(fill.buyOrderId).getUser().getId();
            UUID sellerId = ordersById.get(fill.sellOrderId).getUser().getId();
            walletOwners.add(buyerId);
            walletOwners.add(sellerId);
        }
        Map<UUID, Wallet> wallets = new HashMap<>();
        for (UUID owner : walletOwners) {
            wallets.put(owner, lockWallet(owner));
        }
        if (request != null) {
            var previous = orderRepo.findByUserIdAndIdempotencyKey(userId, incoming.getIdempotencyKey());
            if (previous.isPresent()) {
                return replaySubmission(previous.get(), request);
            }
        }

        if (incoming.getSide() == OrderSide.BUY) {
            reserveCash(wallets.get(userId), notional(incoming.getPrice(), incoming.getQuantity()));
        } else {
            verifyAvailableShares(incoming, active);
        }

        orderRepo.save(incoming);
        for (var fill : fills) {
            Order buy = ordersById.get(fill.buyOrderId);
            Order sell = ordersById.get(fill.sellOrderId);
            if (buy.getUser().getId().equals(sell.getUser().getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Self-trades are prohibited");
            }
            settle(buy, sell, fill.price, fill.quantity, wallets);
        }
        return new Submission(orderMapper.toResponse(incoming), false);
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
        Wallet buyerWallet = wallets.get(buy.getUser().getId());
        Wallet sellerWallet = wallets.get(sell.getUser().getId());
        BigDecimal priceImprovement = notional(buy.getPrice(), quantity).subtract(proceeds);
        buyerWallet.setBalance(buyerWallet.getBalance().add(priceImprovement));
        sellerWallet.setBalance(sellerWallet.getBalance().add(proceeds));

        Stock stock = buy.getStock();
        Portfolio seller = portfolioRepo.findByUserIdAndStockId(sell.getUser().getId(), stock.getId())
                .orElseThrow(() -> new IllegalStateException("Seller portfolio is missing"));
        if (seller.getQuantity() < quantity) {
            throw new IllegalStateException("Seller holdings are below the reserved quantity");
        }
        seller.setQuantity(seller.getQuantity() - quantity);
        Portfolio buyer = portfolioRepo.findByUserIdAndStockId(buy.getUser().getId(), stock.getId())
                .orElseGet(() -> Portfolio.builder().user(buy.getUser()).stock(stock)
                        .quantity(0L).averageBuyPrice(BigDecimal.ZERO).build());
        long newQuantity = Math.addExact(buyer.getQuantity(), quantity);
        BigDecimal existingCost = buyer.getAverageBuyPrice() == null
                ? BigDecimal.ZERO : notional(buyer.getAverageBuyPrice(), buyer.getQuantity());
        buyer.setAverageBuyPrice(existingCost.add(proceeds)
                .divide(BigDecimal.valueOf(newQuantity), 4, RoundingMode.HALF_UP));
        buyer.setQuantity(newQuantity);
        portfolioRepo.save(buyer);

        applyFill(buy, quantity);
        applyFill(sell, quantity);
        tradeRepo.save(Trade.builder().buyOrder(buy).sellOrder(sell).stock(stock)
                .buyer(buy.getUser()).seller(sell.getUser()).price(price)
                .quantity(quantity).tradeTime(Instant.now()).build());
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
