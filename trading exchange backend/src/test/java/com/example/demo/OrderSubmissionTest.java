package com.example.demo;

import org.springframework.context.ApplicationEventPublisher;

import com.example.demo.Mapper.OrderMapper;
import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.PortfolioRepo;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.TradeRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.dto.PlaceOrderRequest;
import com.example.demo.entity.Order;
import com.example.demo.entity.OrderSide;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.OrderType;
import com.example.demo.entity.Portfolio;
import com.example.demo.entity.Stock;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import com.example.demo.service.OrderService;
import com.example.demo.service.PositionLedger;
import com.example.demo.service.TradingSession;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class OrderSubmissionTest {
    private final OrderRepo orders = mock(OrderRepo.class);
    private final StockRepo stocks = mock(StockRepo.class);
    private final WalletRepo wallets = mock(WalletRepo.class);
    private final PortfolioRepo portfolios = mock(PortfolioRepo.class);
    private final TradeRepo trades = mock(TradeRepo.class);
    private final PositionLedger ledger = mock(PositionLedger.class);
    private final OrderService service = new OrderService(orders, stocks, wallets, portfolios, trades,
            Mappers.getMapper(OrderMapper.class), ledger,
            new TradingSession(ZoneId.of("Asia/Kolkata"), LocalTime.of(9, 15), LocalTime.of(15, 30)),
            Clock.fixed(Instant.parse("2026-12-21T05:30:00Z"), ZoneOffset.UTC),
            mock(ApplicationEventPublisher.class));
    private final User user = User.builder().id(UUID.randomUUID()).build();
    private final Stock stock = Stock.builder().id(UUID.randomUUID()).symbol("DEMO").status("ACTIVE")
            .currentPrice(new BigDecimal("100")).build();
    private final Wallet wallet = Wallet.builder().balance(new BigDecimal("1000.0000")).build();
    private final UUID key = UUID.randomUUID();

    @BeforeEach
    void stubLookups() {
        when(stocks.findForUpdate(stock.getId())).thenReturn(Optional.of(stock));
        when(wallets.findForUpdate(user.getId())).thenReturn(Optional.of(wallet));
    }

    @Test
    void marketBuyWithoutLiquidityCancelsAndReplayDoesNotChangeCash() {
        var request = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.MARKET, 5L, null);
        Order[] saved = new Order[1];
        when(orders.save(any(Order.class))).thenAnswer(invocation -> {
            saved[0] = invocation.getArgument(0);
            saved[0].setId(UUID.randomUUID());
            return saved[0];
        });

        var first = service.submitOrder(request, key, user);
        assertFalse(first.replayed());
        assertEquals(user.getId(), first.order().getUserId());
        assertEquals(stock.getId(), first.order().getStockId());
        assertEquals(new BigDecimal("105.0000"), first.order().getPrice());
        assertEquals(5L, first.order().getRemainingQty());
        assertEquals(OrderStatus.CANCELLED, first.order().getStatus());
        assertEquals(key, saved[0].getIdempotencyKey());
        assertEquals(new BigDecimal("1000.0000"), wallet.getBalance());

        when(orders.findByUserIdAndIdempotencyKey(user.getId(), key)).thenReturn(Optional.of(saved[0]));
        stock.setCurrentPrice(new BigDecimal("200"));
        var repeat = service.submitOrder(request, key, user);
        assertTrue(repeat.replayed());
        assertEquals(first.order().getId(), repeat.order().getId());
        var changed = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.MARKET, 6L, null);
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.submitOrder(changed, key, user)).getStatusCode());
        assertEquals(new BigDecimal("1000.0000"), wallet.getBalance());
        verify(orders, times(1)).save(any(Order.class));
        verifyNoInteractions(trades, portfolios);
    }

    @Test
    void rejectsLimitBuyBeforeSavingWhenCashIsInsufficient() {
        var request = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.LIMIT, 11L, new BigDecimal("100"));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.submitOrder(request, key, user)).getStatusCode());
        assertEquals(new BigDecimal("1000.0000"), wallet.getBalance());
        verify(orders, never()).save(any());
    }

    @Test
    void openSellOrderReservesSharesAgainstLaterOrdersWithoutReducingOwnership() {
        when(ledger.balance(user.getId(), stock.getId())).thenReturn(
                new PositionLedger.Balance(10, 0), new PositionLedger.Balance(10, 6));
        Order[] saved = new Order[1];
        when(orders.save(any(Order.class))).thenAnswer(invocation -> {
            saved[0] = invocation.getArgument(0);
            saved[0].setId(UUID.randomUUID());
            return saved[0];
        });

        var request = new PlaceOrderRequest(stock.getId(), OrderSide.SELL, OrderType.LIMIT, 6L, new BigDecimal("95.0000"));
        var first = service.submitOrder(request, key, user);
        assertEquals(new BigDecimal("95.0000"), first.order().getPrice());
        assertEquals(OrderStatus.OPEN, first.order().getStatus());
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of(saved[0]));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.submitOrder(request, UUID.randomUUID(), user)).getStatusCode());
        verify(ledger).reserve(saved[0]);
        verify(orders, times(1)).save(any(Order.class));
        verifyNoInteractions(trades);
    }

    @Test
    void protectedMarketBuyPartiallyFillsAndRefundsRemainder() {
        User seller = User.builder().id(UUID.randomUUID()).build();
        Wallet sellerWallet = Wallet.builder().balance(new BigDecimal("0.0000")).build();
        Portfolio holding = Portfolio.builder().quantity(5L).build();
        when(wallets.findForUpdate(seller.getId())).thenReturn(Optional.of(sellerWallet));
        when(portfolios.findByUserIdAndStockId(seller.getId(), stock.getId())).thenReturn(Optional.of(holding));
        Order within = restingOrder(seller, OrderSide.SELL, "103.0000", 2);
        Order outside = restingOrder(seller, OrderSide.SELL, "106.0000", 3);
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of(within, outside));

        var request = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.MARKET, 5L, null);
        var result = service.submitOrder(request, key, user).order();

        assertEquals(OrderStatus.CANCELLED, result.getStatus());
        assertEquals(3L, result.getRemainingQty());
        assertEquals(new BigDecimal("794.0000"), wallet.getBalance());
        assertEquals(new BigDecimal("206.0000"), sellerWallet.getBalance());
        assertEquals(3L, holding.getQuantity());
        assertEquals(OrderStatus.FILLED, within.getStatus());
        assertEquals(OrderStatus.OPEN, outside.getStatus());
        verify(trades).save(argThat(fill -> fill.getQuantity() == 2
                && fill.getPrice().compareTo(new BigDecimal("103")) == 0));
        verifyNoMoreInteractions(trades);
    }

    @Test
    void protectedMarketSellFillsAtRestingBid() {
        User buyer = User.builder().id(UUID.randomUUID()).build();
        Wallet buyerWallet = Wallet.builder().balance(new BigDecimal("0.0000")).build();
        Portfolio holding = Portfolio.builder().quantity(5L).build();
        when(wallets.findForUpdate(buyer.getId())).thenReturn(Optional.of(buyerWallet));
        when(ledger.balance(user.getId(), stock.getId())).thenReturn(new PositionLedger.Balance(5, 0));
        when(portfolios.findByUserIdAndStockId(user.getId(), stock.getId())).thenReturn(Optional.of(holding));
        Order bid = restingOrder(buyer, OrderSide.BUY, "95.0000", 3);
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of(bid));

        var request = new PlaceOrderRequest(stock.getId(), OrderSide.SELL, OrderType.MARKET, 3L, null);
        var result = service.submitOrder(request, key, user).order();

        assertEquals(OrderStatus.FILLED, result.getStatus());
        assertEquals(0L, result.getRemainingQty());
        assertEquals(2L, holding.getQuantity());
        assertEquals(new BigDecimal("1285.0000"), wallet.getBalance());
        assertEquals(OrderStatus.FILLED, bid.getStatus());
        verify(trades).save(argThat(fill -> fill.getQuantity() == 3
                && fill.getPrice().compareTo(new BigDecimal("95")) == 0));
    }

    @Test
    void protectedMarketSellDoesNotFillBelowItsFloor() {
        Portfolio holding = Portfolio.builder().quantity(5L).build();
        when(ledger.balance(user.getId(), stock.getId())).thenReturn(new PositionLedger.Balance(5, 0));
        when(portfolios.findByUserIdAndStockId(user.getId(), stock.getId())).thenReturn(Optional.of(holding));
        Order bid = restingOrder(User.builder().id(UUID.randomUUID()).build(), OrderSide.BUY, "94.9999", 3);
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of(bid));

        var request = new PlaceOrderRequest(stock.getId(), OrderSide.SELL, OrderType.MARKET, 3L, null);
        var result = service.submitOrder(request, key, user).order();

        assertEquals(OrderStatus.CANCELLED, result.getStatus());
        assertEquals(3L, result.getRemainingQty());
        assertEquals(5L, holding.getQuantity());
        assertEquals(new BigDecimal("1000.0000"), wallet.getBalance());
        assertEquals(OrderStatus.OPEN, bid.getStatus());
        verifyNoInteractions(trades);
    }

    private Order restingOrder(User owner, OrderSide side, String price, long quantity) {
        return Order.builder().id(UUID.randomUUID()).user(owner).stock(stock).side(side)
                .orderType(OrderType.LIMIT).price(new BigDecimal(price)).quantity(quantity)
                .remainingQty(quantity).status(OrderStatus.OPEN)
                .createdAt(java.time.Instant.parse("2026-01-01T00:00:00Z")).build();
    }
}
