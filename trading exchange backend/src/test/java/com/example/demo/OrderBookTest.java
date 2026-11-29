package com.example.demo;

import com.example.demo.matching.Order;
import com.example.demo.matching.OrderBook;
import com.example.demo.matching.Trade;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class OrderBookTest {

    @Test
    void restingLimitOrderWaitsWhenNoMatch() {
        OrderBook book = new OrderBook();
        Order buy = new Order("1", Order.Side.BUY, Order.Type.LIMIT, new BigDecimal("100"), 10, Instant.now());
        List<Trade> trades = book.submit(buy);
        assertTrue(trades.isEmpty());
        assertEquals(new BigDecimal("100"), book.bestBid());
    }

    @Test
    void exactMatchFillsBothOrders() {
        OrderBook book = new OrderBook();
        book.submit(new Order("1", Order.Side.SELL, Order.Type.LIMIT, new BigDecimal("100"), 10, Instant.now()));
        List<Trade> trades = book.submit(new Order("2", Order.Side.BUY, Order.Type.LIMIT, new BigDecimal("100"), 10, Instant.now()));

        assertEquals(1, trades.size());
        assertEquals(10, trades.get(0).quantity);
        assertNull(book.bestAsk());
    }

    @Test
    void partialFillLeavesRemainderResting() {
        OrderBook book = new OrderBook();
        book.submit(new Order("1", Order.Side.SELL, Order.Type.LIMIT, new BigDecimal("100"), 5, Instant.now()));
        List<Trade> trades = book.submit(new Order("2", Order.Side.BUY, Order.Type.LIMIT, new BigDecimal("100"), 10, Instant.now()));

        assertEquals(1, trades.size());
        assertEquals(5, trades.get(0).quantity);
        assertEquals(new BigDecimal("100"), book.bestBid());
    }

    @Test
    void priceTimePriorityFillsEarlierOrderFirst() {
        OrderBook book = new OrderBook();
        book.submit(new Order("1", Order.Side.SELL, Order.Type.LIMIT, new BigDecimal("100"), 5, Instant.now()));
        book.submit(new Order("2", Order.Side.SELL, Order.Type.LIMIT, new BigDecimal("100"), 5, Instant.now()));
        List<Trade> trades = book.submit(new Order("3", Order.Side.BUY, Order.Type.LIMIT, new BigDecimal("100"), 5, Instant.now()));

        assertEquals("1", trades.getFirst().sellOrderId);
    }

    @Test
    void cancelRemovesRestingOrder() {
        OrderBook book = new OrderBook();
        book.submit(new Order("1", Order.Side.BUY, Order.Type.LIMIT, new BigDecimal("100"), 5, Instant.now()));
        assertTrue(book.cancel("1"));
        assertNull(book.bestBid());
    }

    @Test
    void marketOrderConsumesBestAvailablePrices() {
        OrderBook book = new OrderBook();
        book.submit(new Order("1", Order.Side.SELL, Order.Type.LIMIT, new BigDecimal("100"), 5, Instant.now()));
        List<Trade> trades = book.submit(new Order("2", Order.Side.BUY, Order.Type.MARKET, null, 5, Instant.now()));

        assertEquals(1, trades.size());
        assertEquals(new BigDecimal("100"), trades.getFirst().price);
    }
}