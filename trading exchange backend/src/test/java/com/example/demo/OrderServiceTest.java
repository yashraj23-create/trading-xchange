package com.example.demo;

import org.springframework.context.ApplicationEventPublisher;

import com.example.demo.Mapper.OrderMapper;
import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.PortfolioRepo;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.TradeRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.dto.CreateOrderRequest;
import com.example.demo.entity.Order;
import com.example.demo.entity.OrderSide;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.OrderType;
import com.example.demo.entity.Portfolio;
import com.example.demo.entity.Stock;
import com.example.demo.entity.Trade;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import com.example.demo.service.OrderService;
import com.example.demo.service.PositionLedger;
import com.example.demo.service.TradingSession;
import com.example.demo.service.WalletService;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class OrderServiceTest {
    private final TradingSession tradingSession =
            new TradingSession(ZoneId.of("Asia/Kolkata"), LocalTime.of(9, 15), LocalTime.of(15, 30));
    private final Clock tradingClock = Clock.fixed(Instant.parse("2026-12-21T05:30:00Z"), ZoneOffset.UTC);

    @Test
    void rejectsBuyWhenBuyersOwnWalletCannotCoverTheFullOrder() {
        OrderRepo orders = mock(OrderRepo.class);
        StockRepo stocks = mock(StockRepo.class);
        WalletRepo wallets = mock(WalletRepo.class);
        PortfolioRepo portfolios = mock(PortfolioRepo.class);
        TradeRepo trades = mock(TradeRepo.class);
        OrderService service = new OrderService(orders, stocks, wallets, portfolios, trades,
                Mappers.getMapper(OrderMapper.class), mock(PositionLedger.class), tradingSession, tradingClock,
                mock(ApplicationEventPublisher.class));
        User buyer = User.builder().id(UUID.randomUUID()).build();
        Stock stock = Stock.builder().id(UUID.randomUUID()).status("ACTIVE").build();
        BigDecimal available = new BigDecimal("499.99");
        Wallet wallet = Wallet.builder().balance(available).build();
        when(stocks.findForUpdate(stock.getId())).thenReturn(Optional.of(stock));
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of());
        when(wallets.findForUpdate(buyer.getId())).thenReturn(Optional.of(wallet));
        when(orders.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setId(UUID.randomUUID());
            return order;
        });

        var request = new CreateOrderRequest(stock.getId(), OrderSide.BUY,
                OrderType.LIMIT, new BigDecimal("100"), 5L);
        var error = assertThrows(ResponseStatusException.class, () -> service.placeLimitOrder(request, null, buyer));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("Insufficient available cash", error.getReason());
        assertEquals(available, wallet.getBalance());
        verify(wallets).findForUpdate(buyer.getId());
        verifyNoInteractions(portfolios, trades);
    }

    @Test
    void partialFillSettlesAtRestingPriceAndCancelRefundsOnlyOnce() {
        OrderRepo orders = mock(OrderRepo.class);
        StockRepo stocks = mock(StockRepo.class);
        WalletRepo wallets = mock(WalletRepo.class);
        PortfolioRepo portfolios = mock(PortfolioRepo.class);
        TradeRepo trades = mock(TradeRepo.class);
        OrderService service = new OrderService(orders, stocks, wallets, portfolios, trades,
                Mappers.getMapper(OrderMapper.class), mock(PositionLedger.class), tradingSession, tradingClock,
                mock(ApplicationEventPublisher.class));
        WalletService walletService = new WalletService();
        org.springframework.test.util.ReflectionTestUtils.setField(walletService, "walletRepo", wallets);

        User buyer = User.builder().id(UUID.randomUUID()).build();
        User seller = User.builder().id(UUID.randomUUID()).build();
        Stock stock = Stock.builder().id(UUID.randomUUID()).status("ACTIVE").build();
        Wallet buyerWallet = Wallet.builder().balance(new BigDecimal("1000")).build();
        Wallet sellerWallet = Wallet.builder().balance(BigDecimal.ZERO).build();
        Portfolio sellerHolding = Portfolio.builder().quantity(2L).build();
        Order resting = Order.builder().id(UUID.randomUUID()).stock(stock).user(seller)
                .side(OrderSide.SELL).orderType(OrderType.LIMIT).price(new BigDecimal("90"))
                .quantity(2L).remainingQty(2L).status(OrderStatus.OPEN).createdAt(Instant.EPOCH).build();

        when(stocks.findForUpdate(stock.getId())).thenReturn(Optional.of(stock));
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of(resting));
        when(wallets.findForUpdate(buyer.getId())).thenReturn(Optional.of(buyerWallet));
        when(wallets.findForUpdate(seller.getId())).thenReturn(Optional.of(sellerWallet));
        when(portfolios.findByUserIdAndStockId(seller.getId(), stock.getId())).thenReturn(Optional.of(sellerHolding));
        when(portfolios.findByUserIdAndStockId(buyer.getId(), stock.getId())).thenReturn(Optional.empty());
        when(orders.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setId(UUID.randomUUID());
            when(orders.findById(order.getId())).thenReturn(Optional.of(order));
            when(orders.findOwnedStockId(order.getId(), buyer.getId())).thenReturn(Optional.of(stock.getId()));
            return order;
        });

        var placed = service.placeLimitOrder(new CreateOrderRequest(stock.getId(), OrderSide.BUY,
                OrderType.LIMIT, new BigDecimal("100"), 5L), null, buyer).order();
        assertEquals(OrderStatus.PARTIALLY_FILLED, placed.getStatus());
        assertEquals(3L, placed.getRemainingQty());
        assertEquals(0, new BigDecimal("520").compareTo(buyerWallet.getBalance()));
        assertEquals(new BigDecimal("180"), sellerWallet.getBalance());
        assertEquals(0L, sellerHolding.getQuantity());
        assertEquals(OrderStatus.FILLED, resting.getStatus());
        assertThrows(RuntimeException.class, () -> walletService.Withdraw(buyer, new BigDecimal("600")));

        var trade = ArgumentCaptor.forClass(Trade.class);
        verify(trades).save(trade.capture());
        assertEquals(new BigDecimal("90"), trade.getValue().getPrice());
        assertEquals(2L, trade.getValue().getQuantity());
        var buyerHolding = ArgumentCaptor.forClass(Portfolio.class);
        verify(portfolios).save(buyerHolding.capture());
        assertEquals(2L, buyerHolding.getValue().getQuantity());

        assertEquals(OrderStatus.CANCELLED, service.cancelOrder(placed.getId(), buyer).getStatus());
        assertEquals(0, new BigDecimal("820").compareTo(buyerWallet.getBalance()));
        service.cancelOrder(placed.getId(), buyer);
        assertEquals(0, new BigDecimal("820").compareTo(buyerWallet.getBalance()));
    }
}
