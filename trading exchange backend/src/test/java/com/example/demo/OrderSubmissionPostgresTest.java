package com.example.demo;

import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.UserRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.entity.Stock;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import com.example.demo.security.JwtUtil;
import com.example.demo.security.UserPrinciple;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import com.example.demo.service.TradeService;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnabledIfEnvironmentVariable(named = "RUN_ORDER_POSTGRES_TEST", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"simulator.enabled=true", "simulator.api-key=integration-test-key"})
class OrderSubmissionPostgresTest {
    @LocalServerPort
    private int port;
    @Autowired
    private UserRepo users;
    @Autowired
    private WalletRepo wallets;
    @Autowired
    private StockRepo stocks;
    @Autowired
    private OrderRepo orders;
    @Autowired
    private JwtUtil jwt;
    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TradeService trades;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void candlesUseExecutedQuantitiesUtcAndStableTradeIds() {
        var stock = stocks.saveAndFlush(Stock.builder().symbol(UUID.randomUUID().toString())
                .companyName("Candles").totalShares(100L).build());
        var other = stocks.saveAndFlush(Stock.builder().symbol(UUID.randomUUID().toString())
                .companyName("Other").totalShares(100L).build());
        Instant midnight = Instant.parse("2026-12-06T05:30:00+05:30");
        Instant start = midnight.minusSeconds(60);
        Instant end = midnight.plusSeconds(3601);
        assertTrue(trades.history(stock.getId(), "1m", start, end).isEmpty());
        fill(stock, 2, start, "105", 2);
        fill(stock, 1, start, "100.1234", 1);
        fill(stock, 3, midnight.minusSeconds(1), "98", 3);
        fill(stock, 4, midnight.minusSeconds(1), "103", 4);
        fill(other, 5, start, "999", 50);
        fill(stock, 6, midnight, "101", 5);
        fill(stock, 7, midnight.plusSeconds(300), "102", 6);
        fill(stock, 8, midnight.plusSeconds(900), "104", 7);
        fill(stock, 9, midnight.plusSeconds(3600), "106", 8);
        fill(stock, 10, end, "999", 50);

        var bars = trades.history(stock.getId(), "1m", start, end);
        assertEquals(5, bars.size());
        assertEquals(new TradeService.CandleResponse(start, new BigDecimal("100.1234"),
                new BigDecimal("105.0000"), new BigDecimal("98.0000"), new BigDecimal("103.0000"),
                BigDecimal.TEN), bars.getFirst());
        var price = new BigDecimal("101.0000");
        assertEquals(new TradeService.CandleResponse(midnight, price, price, price, price,
                BigDecimal.valueOf(5)), bars.get(1));
        assertTrue(trades.history(stock.getId(), "1m", midnight.plusSeconds(60),
                midnight.plusSeconds(300)).isEmpty());
        assertEquals(5, trades.history(stock.getId(), "5m", start, end).size());
        assertEquals(4, trades.history(stock.getId(), "15m", start, end).size());
        assertEquals(3, trades.history(stock.getId(), "1h", start, end).size());
        var days = trades.history(stock.getId(), "1d", start, end);
        assertEquals(2, days.size());
        assertEquals(midnight.minusSeconds(86400), days.getFirst().timestamp());
        assertEquals(midnight, days.getLast().timestamp());
        assertEquals(BigDecimal.valueOf(26), days.getLast().volume());
    }

    private void fill(Stock stock, long id, Instant time, String price, long quantity) {
        jdbc.update("insert into trades (id, stock_id, trade_time, price, quantity) values (?, ?, ?, ?, ?)",
                new UUID(stock.getId().getMostSignificantBits(), id), stock.getId(),
                java.sql.Timestamp.from(time), new BigDecimal(price), quantity);
    }

    @Test
    void simulatorSettlementPersistsAnAnonymousSideAndFeedsMarketData() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User buyer = createTrader("sim-buyer-" + suffix, "600");
        Stock stock = stocks.save(Stock.builder().symbol("BOT-" + suffix).companyName("Simulator test")
                .totalShares(20L).status("ACTIVE").currentPrice(new BigDecimal("95")).build());
        try (HttpClient client = HttpClient.newHttpClient()) {
            String base = "http://localhost:" + port;
            var sell = HttpRequest.newBuilder(URI.create(base + "/api/bot/orders"))
                    .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                    .header("Idempotency-Key", UUID.randomUUID().toString())
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"stockId":"%s","side":"SELL","orderType":"LIMIT","quantity":5,"price":100}
                            """.formatted(stock.getId())));
            assertEquals(403, client.send(sell.build(), HttpResponse.BodyHandlers.discarding()).statusCode());
            var accepted = client.send(sell.header("X-Simulator-Key", "integration-test-key").build(),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(200, accepted.statusCode(), accepted.body());
            assertEquals(0, jdbc.queryForObject("select count(*) from orders where stock_id = ?",
                    Integer.class, stock.getId()));
            assertEquals(new BigDecimal("95.0000"), stocks.findById(stock.getId()).orElseThrow().getCurrentPrice());
            var bought = client.send(orderRequest(buyer, stock, UUID.randomUUID(), "BUY", 110),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(201, bought.statusCode(), bought.body());
            assertEquals(new BigDecimal("100.0000"), wallets.findByUserId(buyer.getId()).orElseThrow().getBalance());
            assertEquals(new BigDecimal("100.0000"), stocks.findById(stock.getId()).orElseThrow().getCurrentPrice());
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from trades
                    where stock_id = ? and buyer_id = ? and seller_id is null and sell_order_id is null
                    """, Integer.class, stock.getId(), buyer.getId()));

            String history = "/api/stocks/" + stock.getId() + "/candles?interval=1m&from="
                    + Instant.now().minusSeconds(120) + "&to=" + Instant.now();
            for (String path : java.util.List.of("/trade/" + stock.getId(),
                    "/trade/" + stock.getId() + "/candles", history, "/portfolio")) {
                var request = HttpRequest.newBuilder(URI.create(base + path))
                        .header("Authorization", "Bearer " + jwt.generateToken(new UserPrinciple(buyer))).build();
                var response = client.send(request, HttpResponse.BodyHandlers.ofString());
                assertEquals(200, response.statusCode(), response.body());
                assertTrue(response.body().contains("100"), response.body());
                if (path.equals(history)) {
                    assertTrue(response.body().contains("\"timestamp\":\""), response.body());
                }
            }
        } finally {
            jdbc.update("delete from trades where stock_id = ?", stock.getId());
            jdbc.update("delete from orders where stock_id = ?", stock.getId());
            jdbc.update("delete from portfolios where stock_id = ?", stock.getId());
            jdbc.update("delete from wallets where user_id = ?", buyer.getId());
            stocks.deleteById(stock.getId());
            users.deleteById(buyer.getId());
        }
    }

    @Test
    void matchingApiOrdersSettleCashAndSharesOnce() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User buyer = createTrader("buyer-" + suffix, "600");
        User seller = createTrader("seller-" + suffix, "0");
        Stock stock = stocks.save(Stock.builder().symbol("FILL-" + suffix).companyName("Test stock")
                .totalShares(20L).status("ACTIVE").currentPrice(new BigDecimal("100")).build());
        UUID sellKey = UUID.randomUUID();
        UUID buyKey = UUID.randomUUID();
        HttpClient client = HttpClient.newHttpClient();
        try {
            jdbc.update("insert into portfolios (id, user_id, stock_id, quantity, average_buy_price) values (?, ?, ?, ?, ?)",
                    UUID.randomUUID(), seller.getId(), stock.getId(), 5L, new BigDecimal("80"));
            var sellRequest = orderRequest(seller, stock, sellKey, "SELL", 100);
            var buyRequest = orderRequest(buyer, stock, buyKey, "BUY", 110);
            assertEquals(201, client.send(sellRequest, HttpResponse.BodyHandlers.discarding()).statusCode());
            var bought = client.send(buyRequest, HttpResponse.BodyHandlers.ofString());
            assertEquals(201, bought.statusCode(), bought.body());
            assertEquals(200, client.send(buyRequest, HttpResponse.BodyHandlers.discarding()).statusCode());
            for (var trader : java.util.List.of(buyer, seller)) {
                var key = trader == buyer ? buyKey : sellKey;
                var order = orders.findByUserIdAndIdempotencyKey(trader.getId(), key).orElseThrow();
                assertEquals(OrderStatus.FILLED, order.getStatus());
                assertEquals(0L, order.getRemainingQty());
            }
            assertEquals(1, jdbc.queryForObject("select count(*) from trades where stock_id = ?", Integer.class, stock.getId()));
            assertEquals(new BigDecimal("100.0000"), wallets.findByUserId(buyer.getId()).orElseThrow().getBalance());
            assertEquals(new BigDecimal("500.0000"), wallets.findByUserId(seller.getId()).orElseThrow().getBalance());
            assertEquals(5L, jdbc.queryForObject("select quantity from portfolios where stock_id = ? and user_id = ?",
                    Long.class, stock.getId(), buyer.getId()));
            assertEquals(0L, jdbc.queryForObject("select quantity from portfolios where stock_id = ? and user_id = ?",
                    Long.class, stock.getId(), seller.getId()));
        } finally {
            jdbc.update("delete from trades where stock_id = ?", stock.getId());
            jdbc.update("delete from orders where stock_id = ?", stock.getId());
            jdbc.update("delete from portfolios where stock_id = ?", stock.getId());
            jdbc.update("delete from wallets where user_id in (?, ?)", buyer.getId(), seller.getId());
            stocks.deleteById(stock.getId());
            users.deleteById(buyer.getId());
            users.deleteById(seller.getId());
        }
    }

    private User createTrader(String username, String balance) {
        User user = users.save(User.builder().username(username).email(username + "@example.invalid")
                .passwordHash("unused").build());
        wallets.save(Wallet.builder().user(user).balance(new BigDecimal(balance)).build());
        return user;
    }

    private HttpRequest orderRequest(User user, Stock stock, UUID key, String side, int price) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/orders"))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + jwt.generateToken(new UserPrinciple(user)))
                .header("Idempotency-Key", key.toString())
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"stockId":"%s","side":"%s","orderType":"LIMIT","quantity":5,"price":%d}
                        """.formatted(stock.getId(), side, price))).build();
    }

    @Test
    void concurrentRetriesPersistOneOrderAndDebitWalletOnce() throws Exception {
        String suffix = UUID.randomUUID().toString();
        String symbol = "TEST-" + suffix.toUpperCase(java.util.Locale.ROOT);
        User user = users.save(User.builder().username(suffix).email(suffix + "@example.invalid")
                .passwordHash("unused").build());
        wallets.save(Wallet.builder().user(user).balance(new BigDecimal("600")).build());
        Stock stock = stocks.save(Stock.builder().symbol(symbol).companyName("Test stock")
                .totalShares(20L).status("ACTIVE").currentPrice(new BigDecimal("100")).build());
        UUID key = UUID.randomUUID();
        HttpClient client = HttpClient.newHttpClient();
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/orders"))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .header("Idempotency-Key", key.toString()).POST(HttpRequest.BodyPublishers.ofString(
                        """
                        {"stockId":"%s","side":"BUY","orderType":"LIMIT","quantity":5,"price":100}
                        """.formatted(stock.getId())));
        try {
            assertEquals(401, client.send(builder.build(), HttpResponse.BodyHandlers.discarding()).statusCode());
            var request = builder.header("Authorization", "Bearer " + jwt.generateToken(new UserPrinciple(user))).build();
            var first = client.sendAsync(request, HttpResponse.BodyHandlers.ofString());
            var second = client.sendAsync(request, HttpResponse.BodyHandlers.ofString());
            var responses = java.util.List.of(first.join(), second.join());
            assertEquals(java.util.List.of(200, 201), responses.stream().map(HttpResponse::statusCode).sorted().toList(),
                    responses.toString() + responses.stream().map(HttpResponse::body).toList());
            assertEquals(responses.getFirst().body(), responses.getLast().body());
            assertEquals(1, jdbc.queryForObject("select count(*) from orders where user_id = ?", Integer.class, user.getId()));
            var order = orders.findByUserIdAndIdempotencyKey(user.getId(), key).orElseThrow();
            assertEquals(5L, order.getRemainingQty());
            assertEquals(new BigDecimal("100.0000"), wallets.findByUserId(user.getId()).orElseThrow().getBalance());
        } finally {
            jdbc.update("delete from orders where user_id = ?", user.getId());
            jdbc.update("delete from wallets where user_id = ?", user.getId());
            stocks.deleteById(stock.getId());
            users.deleteById(user.getId());
        }
    }
}
