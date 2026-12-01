package com.example.demo;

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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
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
    private final OrderService service = new OrderService(orders, stocks, wallets, portfolios, trades,
            Mappers.getMapper(OrderMapper.class));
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
    void marketBuyReservesAtProtectedPriceAndReplayDoesNotReserveAgain() {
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
        assertEquals(OrderStatus.OPEN, first.order().getStatus());
        assertEquals(key, saved[0].getIdempotencyKey());
        assertEquals(new BigDecimal("475.0000"), wallet.getBalance());

        when(orders.findByUserIdAndIdempotencyKey(user.getId(), key)).thenReturn(Optional.of(saved[0]));
        stock.setCurrentPrice(new BigDecimal("200"));
        var repeat = service.submitOrder(request, key, user);
        assertTrue(repeat.replayed());
        assertEquals(first.order().getId(), repeat.order().getId());
        var changed = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.MARKET, 6L, null);
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.submitOrder(changed, key, user)).getStatusCode());
        assertEquals(new BigDecimal("475.0000"), wallet.getBalance());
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
        Portfolio holding = Portfolio.builder().quantity(10L).build();
        when(portfolios.findByUserIdAndStockId(user.getId(), stock.getId())).thenReturn(Optional.of(holding));
        Order[] saved = new Order[1];
        when(orders.save(any(Order.class))).thenAnswer(invocation -> {
            saved[0] = invocation.getArgument(0);
            saved[0].setId(UUID.randomUUID());
            return saved[0];
        });

        var request = new PlaceOrderRequest(stock.getId(), OrderSide.SELL, OrderType.MARKET, 6L, null);
        var first = service.submitOrder(request, key, user);
        assertEquals(new BigDecimal("95.0000"), first.order().getPrice());
        assertEquals(OrderStatus.OPEN, first.order().getStatus());
        when(orders.findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(eq(stock.getId()), any()))
                .thenReturn(List.of(saved[0]));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.submitOrder(request, UUID.randomUUID(), user)).getStatusCode());
        assertEquals(10L, holding.getQuantity());
        verify(orders, times(1)).save(any(Order.class));
        verifyNoInteractions(trades);
    }
}
