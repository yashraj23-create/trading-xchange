package com.example.demo;

import org.springframework.context.ApplicationEventPublisher;

import com.example.demo.Mapper.OrderMapper;
import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.PortfolioRepo;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.TradeRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.dto.PlaceOrderRequest;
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
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class BotOrderServiceTest {
    private final OrderRepo orders = mock(OrderRepo.class);
    private final StockRepo stocks = mock(StockRepo.class);
    private final WalletRepo wallets = mock(WalletRepo.class);
    private final PortfolioRepo portfolios = mock(PortfolioRepo.class);
    private final TradeRepo trades = mock(TradeRepo.class);
    private final OrderService service = new OrderService(orders, stocks, wallets, portfolios,
            trades, Mappers.getMapper(OrderMapper.class), mock(PositionLedger.class),
            new TradingSession(ZoneId.of("Asia/Kolkata"), LocalTime.of(9, 15), LocalTime.of(15, 30)),
            Clock.fixed(Instant.parse("2026-12-21T05:30:00Z"), ZoneOffset.UTC),
            mock(ApplicationEventPublisher.class));

    @Test
    void botOrdersStayIsolatedByStockAndReplayDoesNotConsumeLiquidityTwice() {
        Stock first = stock();
        Stock second = stock();
        bot(first, OrderSide.SELL, 5);
        assertEquals(OrderStatus.OPEN, bot(second, OrderSide.BUY, 2).status());
        verifyNoInteractions(trades);
        UUID key = UUID.randomUUID();
        var buy = request(first, OrderSide.BUY, 2);
        var receipt = committed(() -> service.submitBotOrder(buy, key));
        assertEquals(OrderStatus.FILLED, receipt.status());
        assertEquals(receipt, committed(() -> service.submitBotOrder(buy, key)));
        var execution = ArgumentCaptor.forClass(Trade.class);
        verify(trades).save(execution.capture());
        assertEquals(first, execution.getValue().getStock());
        assertEquals(2L, execution.getValue().getQuantity());
        assertNull(execution.getValue().getBuyer());
        assertNull(execution.getValue().getSeller());
        verifyNoInteractions(wallets, portfolios);
    }

    @Test
    void userBuysFromBotAndReceivesSharesAtRestingPrice() {
        Stock stock = stock();
        bot(stock, OrderSide.SELL, 2);
        User user = User.builder().id(UUID.randomUUID()).build();
        Wallet wallet = Wallet.builder().balance(new BigDecimal("1000")).build();
        when(wallets.findForUpdate(user.getId())).thenReturn(Optional.of(wallet));
        var buy = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.LIMIT,
                5L, new BigDecimal("105"));

        var receipt = committed(() -> service.submitOrder(buy, UUID.randomUUID(), user)).order();
        assertEquals(OrderStatus.PARTIALLY_FILLED, receipt.getStatus());
        assertEquals(3L, receipt.getRemainingQty());
        assertEquals(0, new BigDecimal("485").compareTo(wallet.getBalance()));
        var holding = ArgumentCaptor.forClass(Portfolio.class);
        verify(portfolios).save(holding.capture());
        assertEquals(2L, holding.getValue().getQuantity());
        var execution = ArgumentCaptor.forClass(Trade.class);
        verify(trades).save(execution.capture());
        assertEquals(user, execution.getValue().getBuyer());
        assertNull(execution.getValue().getSellOrder());
        assertEquals(0, new BigDecimal("100").compareTo(stock.getCurrentPrice()));
    }

    @Test
    void failedSettlementDoesNotConsumeRestingBotQuantity() {
        Stock stock = stock();
        bot(stock, OrderSide.SELL, 2);
        when(trades.save(any(Trade.class))).thenThrow(new IllegalStateException("database unavailable"))
                .thenAnswer(invocation -> invocation.getArgument(0));
        assertThrows(IllegalStateException.class, () -> bot(stock, OrderSide.BUY, 2));
        assertEquals(OrderStatus.FILLED, bot(stock, OrderSide.BUY, 2).status());
    }

    private Stock stock() {
        Stock stock = Stock.builder().id(UUID.randomUUID()).status("ACTIVE").build();
        when(stocks.findForUpdate(stock.getId())).thenReturn(Optional.of(stock));
        return stock;
    }

    private OrderService.BotSubmission bot(Stock stock, OrderSide side, long quantity) {
        return committed(() -> service.submitBotOrder(request(stock, side, quantity), UUID.randomUUID()));
    }

    private static PlaceOrderRequest request(Stock stock, OrderSide side, long quantity) {
        return new PlaceOrderRequest(stock.getId(), side, OrderType.LIMIT, quantity, new BigDecimal("100"));
    }

    private static <T> T committed(Supplier<T> work) {
        TransactionSynchronizationManager.initSynchronization();
        int status = TransactionSynchronization.STATUS_ROLLED_BACK;
        try {
            T result = work.get();
            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(TransactionSynchronization::afterCommit);
            status = TransactionSynchronization.STATUS_COMMITTED;
            return result;
        } finally {
            int completion = status;
            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(synchronization -> synchronization.afterCompletion(completion));
            TransactionSynchronizationManager.clearSynchronization();
        }
    }
}
