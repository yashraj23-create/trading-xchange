package com.example.demo;

import com.example.demo.matching.Order;
import com.example.demo.matching.OrderBook;
import com.example.demo.matching.Trade;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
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

    @Test
    void betterPriceWinsAndPartialFillKeepsQueuePosition() {
        OrderBook book = new OrderBook();
        book.submit(limit("higher-ask", Order.Side.SELL, "110", 5));
        book.submit(limit("first", Order.Side.SELL, "100", 5));
        book.submit(limit("second", Order.Side.SELL, "100", 5));

        assertEquals("first", book.submit(limit("buy-1", Order.Side.BUY, "110", 2)).getFirst().sellOrderId);
        List<Trade> trades = book.submit(limit("buy-2", Order.Side.BUY, "110", 4));
        assertEquals(List.of("first", "second"), trades.stream().map(trade -> trade.sellOrderId).toList());
        assertEquals(List.of(3L, 1L), trades.stream().map(trade -> trade.quantity).toList());
    }

    @Test
    void rejectsInvalidAndDuplicateOrdersBeforeMatching() {
        OrderBook book = new OrderBook();
        Order original = limit("active", Order.Side.SELL, "100", 5);
        book.submit(original);

        assertThrows(IllegalArgumentException.class, () -> book.submit(limit("active", Order.Side.BUY, "100", 5)));
        assertThrows(IllegalArgumentException.class, () -> book.submit(limit("invalid", Order.Side.BUY, "100", -1)));
        assertThrows(IllegalArgumentException.class, () -> book.submit(limit("invalid", Order.Side.BUY, "0", 1)));
        assertThrows(IllegalArgumentException.class, () -> book.submit(
                new Order("invalid", Order.Side.BUY, Order.Type.LIMIT, null, 1, Instant.now())));
        assertEquals(0, original.getFilledQuantity());
        assertTrue(book.cancel("active"));
        assertEquals(Order.Status.CANCELLED, original.getStatus());
        assertNull(book.bestAsk());
    }

    @Test
    void partialMarketFillCancelsRemainderAndKeepsFilledQuantity() {
        OrderBook book = new OrderBook();
        book.submit(limit("sell", Order.Side.SELL, "100", 3));
        Order market = new Order("market", Order.Side.BUY, Order.Type.MARKET, null, 5, Instant.now());

        assertEquals(3, book.submit(market).getFirst().quantity);
        assertEquals(3, market.getFilledQuantity());
        assertEquals(Order.Status.CANCELLED, market.getStatus());
        assertFalse(book.cancel("market"));
        assertNull(book.bestBid());
    }

    @Test
    void concurrentOrdersCannotOverfillRestingQuantity() throws Exception {
        OrderBook book = new OrderBook();
        Order resting = limit("sell", Order.Side.SELL, "100", 10);
        book.submit(resting);
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> {
                start.await();
                return book.submit(limit("buy-1", Order.Side.BUY, "100", 7));
            });
            var second = executor.submit(() -> {
                start.await();
                return book.submit(limit("buy-2", Order.Side.BUY, "100", 7));
            });
            start.countDown();

            long firstQuantity = first.get(5, TimeUnit.SECONDS).stream().mapToLong(trade -> trade.quantity).sum();
            long secondQuantity = second.get(5, TimeUnit.SECONDS).stream().mapToLong(trade -> trade.quantity).sum();
            assertEquals(10, firstQuantity + secondQuantity);
            assertEquals(10, resting.getFilledQuantity());
            assertNull(book.bestAsk());
        }
    }

    private Order limit(String id, Order.Side side, String price, long quantity) {
        return new Order(id, side, Order.Type.LIMIT, new BigDecimal(price), quantity, Instant.now());
    }
}
