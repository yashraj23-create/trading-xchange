package com.example.demo;

import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.RoleRepo;
import com.example.demo.dto.PlaceOrderRequest;
import com.example.demo.entity.OrderSide;
import com.example.demo.entity.OrderType;
import com.example.demo.entity.Role;
import com.example.demo.service.OrderService;
import com.example.demo.service.WalletService;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.UserRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.entity.Stock;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import com.example.demo.security.JwtUtil;
import com.example.demo.security.UserPrinciple;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.WebSocket;
import java.net.http.WebSocketHandshakeException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import com.example.demo.service.TradeService;
import com.example.demo.service.PositionLedger;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@EnabledIfEnvironmentVariable(named = "RUN_ORDER_POSTGRES_TEST", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"simulator.enabled=true", "simulator.api-key=integration-test-key",
                "exchange.wallet.funding.minimum=0.10", "exchange.wallet.funding.maximum=1000.00",
                "exchange.wallet.funding.balance-cap=2000.00"})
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
    @Autowired
    private PositionLedger positionLedger;
    @Autowired
    private OrderService orderService;
    @Autowired
    private WalletService walletService;
    @Autowired
    private TransactionTemplate transaction;
    @Autowired
    private RoleRepo roles;
    @MockitoBean
    private Clock tradingClock;

    @BeforeEach
    void openTradingSession() {
        when(tradingClock.instant()).thenReturn(Instant.parse("2026-12-21T05:30:00Z"));
    }

    @DynamicPropertySource
    static void configureSigningKey(DynamicPropertyRegistry registry) {
        String signingKey = UUID.randomUUID().toString();
        registry.add("exchange.jwt.signing-key", () -> signingKey);
    }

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

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void matchingApiOrdersSettleCashAndSharesOnce(boolean marketBuy) throws Exception {
        String suffix = UUID.randomUUID().toString();
        User buyer = createTrader("buyer-" + suffix, "700");
        User seller = createTrader("seller-" + suffix, "0");
        Stock stock = stocks.save(Stock.builder().symbol("FILL-" + suffix).companyName("Test stock")
                .totalShares(20L).status("ACTIVE").currentPrice(new BigDecimal("100")).build());
        UUID sellKey = UUID.randomUUID();
        UUID buyKey = UUID.randomUUID();
        HttpClient client = HttpClient.newHttpClient();
        try {
            seedPosition(seller, stock, 5);
            var sellRequest = orderRequest(seller, stock, sellKey, "SELL", 100);
            var buyRequest = marketBuy
                    ? orderRequest(buyer, buyKey, """
                            {"stockId":"%s","side":"BUY","orderType":"MARKET","quantity":6}
                            """.formatted(stock.getId()))
                    : orderRequest(buyer, stock, buyKey, "BUY", 110);
            assertEquals(201, client.send(sellRequest, HttpResponse.BodyHandlers.discarding()).statusCode());
            var bought = client.send(buyRequest, HttpResponse.BodyHandlers.ofString());
            assertEquals(201, bought.statusCode(), bought.body());
            assertEquals(200, client.send(buyRequest, HttpResponse.BodyHandlers.discarding()).statusCode());
            for (var trader : java.util.List.of(buyer, seller)) {
                var key = trader == buyer ? buyKey : sellKey;
                var order = orders.findByUserIdAndIdempotencyKey(trader.getId(), key).orElseThrow();
                boolean cancelledRemainder = marketBuy && trader == buyer;
                assertEquals(cancelledRemainder ? OrderStatus.CANCELLED : OrderStatus.FILLED, order.getStatus());
                assertEquals(cancelledRemainder ? 1L : 0L, order.getRemainingQty());
            }
            assertEquals(1, jdbc.queryForObject("select count(*) from trades where stock_id = ?", Integer.class, stock.getId()));
            assertEquals(new BigDecimal("200.0000"), wallets.findByUserId(buyer.getId()).orElseThrow().getBalance());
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

    @Test
    void registeredTraderCanSignInListAndCancelPartialLimitWithoutLosingEquity() throws Exception {
        String suffix = UUID.randomUUID().toString();
        String username = "limit-" + suffix.substring(0, 12);
        String email = suffix + "@example.invalid";
        User seller = createTrader("limit-seller-" + suffix, "0");
        Stock stock = stocks.save(Stock.builder().symbol("P1-" + suffix).companyName("Test limit stock")
                .totalShares(20L).status("ACTIVE").currentPrice(new BigDecimal("100")).build());
        HttpClient client = HttpClient.newHttpClient();
        JsonMapper json = new JsonMapper();
        User buyer = null;
        try {
            var signup = send(client, "POST", "/user/signup", null, """
                    {"username":"%s","email":"%s","password":"test-pass-123"}
                    """.formatted(username, email));
            assertEquals(201, signup.statusCode(), signup.body());
            buyer = users.findByEmail(email).orElseThrow();
            assertEquals(0, wallets.findByUserId(buyer.getId()).orElseThrow().getBalance().signum());
            assertEquals(409, send(client, "POST", "/user/signup", null, """
                    {"username":"%s","email":"%s","password":"test-pass-123"}
                    """.formatted(username, email)).statusCode());
            assertEquals(401, send(client, "POST", "/user/login", null, """
                    {"email":"%s","password":"incorrect"}
                    """.formatted(email)).statusCode());
            var login = send(client, "POST", "/user/login", null, """
                    {"email":"%s","password":"test-pass-123"}
                    """.formatted(email));
            assertEquals(200, login.statusCode(), login.body());
            String token = login.body();
            String sellerToken = jwt.generateToken(new UserPrinciple(seller));
            assertEquals(200, client.send(fundingRequest(buyer, UUID.randomUUID(), "{\"amount\":1000}"),
                    HttpResponse.BodyHandlers.discarding()).statusCode());

            var buy = orderRequest(token, UUID.randomUUID(), """
                    {"stockId":"%s","side":"BUY","orderType":"LIMIT","quantity":5,"price":100}
                    """.formatted(stock.getId()));
            var submitted = client.send(buy, HttpResponse.BodyHandlers.ofString());
            assertEquals(201, submitted.statusCode(), submitted.body());
            String orderId = json.readTree(submitted.body()).get("id").asText();
            assertCashAndEquity(json, send(client, "GET", "/portfolio", token, null), "500", "500");
            assertEquals(0, json.readTree(send(client, "GET", "/api/orders", sellerToken, null).body())
                    .get("orders").size());
            assertEquals(404, send(client, "DELETE", "/order/" + orderId, sellerToken, null).statusCode());

            seedPosition(seller, stock, 2);
            var sell = orderRequest(seller, UUID.randomUUID(), """
                    {"stockId":"%s","side":"SELL","orderType":"LIMIT","quantity":2,"price":100}
                    """.formatted(stock.getId()));
            assertEquals(201, client.send(sell, HttpResponse.BodyHandlers.discarding()).statusCode());
            var listed = json.readTree(send(client, "GET", "/api/orders?openOnly=true&size=1", token, null).body());
            JsonNode order = listed.get("orders").get(0);
            assertEquals(stock.getSymbol(), order.get("symbol").asText());
            assertEquals("PARTIALLY_FILLED", order.get("status").asText());
            assertEquals(3, order.get("remainingQty").asInt());
            assertCashAndEquity(json, send(client, "GET", "/portfolio", token, null), "500", "300");

            var cancelled = send(client, "DELETE", "/order/" + orderId, token, null);
            assertEquals(200, cancelled.statusCode(), cancelled.body());
            assertEquals("CANCELLED", json.readTree(cancelled.body()).get("status").asText());
            assertEquals(200, send(client, "DELETE", "/order/" + orderId, token, null).statusCode());
            assertEquals(0, json.readTree(send(client, "GET", "/api/orders?openOnly=true", token, null).body())
                    .get("orders").size());
            assertEquals("CANCELLED", json.readTree(send(client, "GET", "/api/orders", token, null).body())
                    .get("orders").get(0).get("status").asText());
            assertCashAndEquity(json, send(client, "GET", "/portfolio", token, null), "800", "0");
        } finally {
            jdbc.update("delete from trades where stock_id = ?", stock.getId());
            jdbc.update("delete from orders where stock_id = ?", stock.getId());
            jdbc.update("delete from portfolios where stock_id = ?", stock.getId());
            stocks.deleteById(stock.getId());
            wallets.findByUserId(seller.getId()).ifPresent(wallets::delete);
            users.deleteById(seller.getId());
            if (buyer != null) {
                wallets.findByUserId(buyer.getId()).ifPresent(wallet -> {
                    jdbc.update("delete from wallet_transactions where wallet_id = ?", wallet.getId());
                    wallets.delete(wallet);
                });
                users.deleteById(buyer.getId());
            }
        }
    }

    @Test
    void sellReservationsFillsAndCancellationReconcileWithoutDuplicatePostings() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User seller = createTrader("ledger-seller-" + suffix, "0");
        User buyer = createTrader("ledger-buyer-" + suffix, "2000");
        Stock stock = positionStock(suffix);
        seedPosition(seller, stock, 10);
        HttpClient client = HttpClient.newHttpClient();
        String sellerToken = jwt.generateToken(new UserPrinciple(seller));

        var sell = positionOrder(seller, stock, "SELL", 8, 100);
        var placed = client.send(sell, HttpResponse.BodyHandlers.ofString());
        assertEquals(201, placed.statusCode(), placed.body());
        String sellId = new JsonMapper().readTree(placed.body()).get("id").asText();
        assertPosition(seller, stock, 10, 8, 2);
        assertEquals(200, client.send(sell, HttpResponse.BodyHandlers.discarding()).statusCode());
        assertEquals(2, postingCount(seller, stock));

        var firstBuy = positionOrder(buyer, stock, "BUY", 2, 110);
        assertEquals(201, client.send(firstBuy, HttpResponse.BodyHandlers.discarding()).statusCode());
        assertEquals(200, client.send(firstBuy, HttpResponse.BodyHandlers.discarding()).statusCode());
        assertPosition(seller, stock, 8, 6, 2);
        assertPosition(buyer, stock, 2, 0, 2);

        var secondBuy = positionOrder(buyer, stock, "BUY", 3, 105);
        assertEquals(201, client.send(secondBuy, HttpResponse.BodyHandlers.discarding()).statusCode());
        assertPosition(seller, stock, 5, 3, 2);
        assertPosition(buyer, stock, 5, 0, 5);

        var result = send(client, "DELETE", "/order/" + sellId, sellerToken, null);
        assertEquals(200, result.statusCode(), result.body());
        assertEquals(200, send(client, "DELETE", "/order/" + sellId, sellerToken, null).statusCode());
        assertPosition(seller, stock, 5, 0, 5);
        assertEquals(5, postingCount(seller, stock));
        assertEquals(2, postingCount(buyer, stock));
        assertEquals(-3L, jdbc.queryForObject(
                "select reserved_delta from position_ledger where entry_type = 'SELL_RELEASED' and reference_id = ?",
                Long.class, UUID.fromString(sellId)));

        var marketSell = orderRequest(seller, UUID.randomUUID(), """
                {"stockId":"%s","side":"SELL","orderType":"MARKET","quantity":2}
                """.formatted(stock.getId()));
        var marketResult = client.send(marketSell, HttpResponse.BodyHandlers.ofString());
        assertEquals(201, marketResult.statusCode(), marketResult.body());
        assertEquals("CANCELLED", new JsonMapper().readTree(marketResult.body()).get("status").asText());
        assertPosition(seller, stock, 5, 0, 5);
        assertEquals(7, postingCount(seller, stock));

        var response = send(client, "GET", "/portfolio/positions/reconciliation", sellerToken, null);
        assertEquals(200, response.statusCode(), response.body());
        assertEquals(5, new JsonMapper().readTree(response.body()).get(0).get("ledgerAvailable").asInt());
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
                () -> jdbc.update("update position_ledger set reason = 'rewrite' where user_id = ?", seller.getId()));
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
                () -> jdbc.update("delete from position_ledger where user_id = ?", seller.getId()));
    }

    @Test
    void concurrentSellsCannotReserveMoreThanOwned() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User seller = createTrader("ledger-race-" + suffix, "0");
        Stock stock = positionStock(suffix);
        seedPosition(seller, stock, 10);
        HttpClient client = HttpClient.newHttpClient();

        var first = client.sendAsync(positionOrder(seller, stock, "SELL", 7, 100), HttpResponse.BodyHandlers.ofString());
        var second = client.sendAsync(positionOrder(seller, stock, "SELL", 7, 101), HttpResponse.BodyHandlers.ofString());
        CompletableFuture.allOf(first, second).join();
        var statuses = java.util.stream.Stream.of(first.join(), second.join()).map(HttpResponse::statusCode).sorted().toList();
        assertEquals(java.util.List.of(201, 409), statuses);
        assertPosition(seller, stock, 10, 7, 3);
        assertEquals(2, postingCount(seller, stock));
    }

    @Test
    void selfTradeCancelsTakerRemainderAndPreservesEarlierFills() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User seller = createTrader("ledger-rollback-seller-" + suffix, "0");
        User buyer = createTrader("ledger-rollback-buyer-" + suffix, "1000");
        Stock stock = positionStock(suffix);
        seedPosition(seller, stock, 4);
        seedPosition(buyer, stock, 4);
        HttpClient client = HttpClient.newHttpClient();
        assertEquals(201, client.send(positionOrder(seller, stock, "SELL", 2, 100),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        assertEquals(201, client.send(positionOrder(buyer, stock, "SELL", 2, 101),
                HttpResponse.BodyHandlers.discarding()).statusCode());

        var taker = positionOrder(buyer, stock, "BUY", 4, 102);
        var closed = client.send(taker, HttpResponse.BodyHandlers.ofString());
        assertEquals(201, closed.statusCode(), closed.body());
        var order = new JsonMapper().readTree(closed.body());
        assertEquals("CANCELLED", order.get("status").asText());
        assertEquals(2, order.get("remainingQty").asInt());
        var retry = client.send(taker, HttpResponse.BodyHandlers.ofString());
        assertEquals(200, retry.statusCode());
        assertEquals(order.get("id").asText(), new JsonMapper().readTree(retry.body()).get("id").asText());
        assertPosition(seller, stock, 2, 0, 2);
        assertPosition(buyer, stock, 6, 2, 4);
        assertEquals(3, postingCount(seller, stock));
        assertEquals(3, postingCount(buyer, stock));
        assertEquals(1, jdbc.queryForObject("select count(*) from trades where stock_id = ?", Integer.class, stock.getId()));
        assertEquals(0, new BigDecimal("800").compareTo(wallets.findByUserId(buyer.getId()).orElseThrow().getBalance()));

        var ownAskOnly = client.send(positionOrder(buyer, stock, "BUY", 2, 102), HttpResponse.BodyHandlers.ofString());
        assertEquals("CANCELLED", new JsonMapper().readTree(ownAskOnly.body()).get("status").asText());
        assertPosition(buyer, stock, 6, 2, 4);
        assertEquals(3, postingCount(buyer, stock));
        assertEquals(0, new BigDecimal("800").compareTo(wallets.findByUserId(buyer.getId()).orElseThrow().getBalance()));
    }

    @Test
    void transactionRollbackStillRevertsACompletedSettlement() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User seller = createTrader("rollback-seller-" + suffix, "0");
        User buyer = createTrader("rollback-buyer-" + suffix, "1000");
        Stock stock = positionStock(suffix);
        seedPosition(seller, stock, 4);
        HttpClient client = HttpClient.newHttpClient();
        assertEquals(201, client.send(positionOrder(seller, stock, "SELL", 2, 100),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        transaction.executeWithoutResult(status -> {
            var request = new PlaceOrderRequest(stock.getId(), OrderSide.BUY, OrderType.LIMIT, 2L, new BigDecimal("100"));
            assertEquals(OrderStatus.FILLED, orderService.submitOrder(request, UUID.randomUUID(), buyer).order().getStatus());
            status.setRollbackOnly();
        });
        assertPosition(seller, stock, 4, 2, 2);
        assertTrue(positionLedger.reconcile(buyer.getId()).isEmpty());
        assertEquals(0, jdbc.queryForObject("select count(*) from trades where stock_id = ?", Integer.class, stock.getId()));
        assertEquals(0, new BigDecimal("1000").compareTo(wallets.findByUserId(buyer.getId()).orElseThrow().getBalance()));
    }

    @Test
    void reconciliationDetectsProjectionDriftAndCorrectionsPreserveHistory() {
        String suffix = UUID.randomUUID().toString();
        User user = createTrader("ledger-correction-" + suffix, "0");
        Stock stock = positionStock(suffix);
        seedPosition(user, stock, 4);
        UUID posting = jdbc.queryForObject("select id from position_ledger where user_id = ?",
                UUID.class, user.getId());
        String reverse = """
                insert into position_ledger (user_id, stock_id, entry_type, reference_id, owned_delta, reserved_delta, reason)
                values (?, ?, 'CORRECTION', ?, -4, 0, 'Correct test opening balance')
                """;
        jdbc.update(reverse, user.getId(), stock.getId(), posting);
        assertEquals(2, postingCount(user, stock));
        assertEquals(false, positionLedger.reconcile(user.getId()).getFirst().consistent());
        jdbc.update("update portfolios set quantity = 0 where user_id = ? and stock_id = ?", user.getId(), stock.getId());
        assertPosition(user, stock, 0, 0, 0);
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataAccessException.class,
                () -> jdbc.update(reverse, user.getId(), stock.getId(), posting));
    }

    @Test
    void flywayUpgradeCarriesForwardOwnedSharesAndOnlyActiveSellRemainders() {
        String schema = "ledger_upgrade_" + UUID.randomUUID().toString().replace("-", "");
        UUID stockId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID portfolioId = UUID.randomUUID();
        UUID activeOrder = UUID.randomUUID();
        jdbc.execute("create schema " + schema);
        try {
            jdbc.execute("create table " + schema + ".stocks (id uuid primary key, status varchar(255))");
            jdbc.execute("create table " + schema + ".users (id uuid primary key)");
            jdbc.execute("create table " + schema + ".portfolios "
                    + "(id uuid primary key, user_id uuid not null, stock_id uuid not null, quantity bigint not null)");
            jdbc.execute("create table " + schema + ".orders (id uuid primary key, user_id uuid not null, "
                    + "stock_id uuid not null, side text not null, status text not null, remaining_qty bigint not null)");
            jdbc.update("insert into " + schema + ".stocks values (?, 'active')", stockId);
            jdbc.update("insert into " + schema + ".users values (?)", userId);
            jdbc.update("insert into " + schema + ".portfolios values (?, ?, ?, 7)", portfolioId, userId, stockId);
            jdbc.update("insert into " + schema + ".orders values (?, ?, ?, 'SELL', 'PARTIALLY_FILLED', 3)",
                    activeOrder, userId, stockId);
            jdbc.update("insert into " + schema + ".orders values (?, ?, ?, 'SELL', 'CANCELLED', 2)",
                    UUID.randomUUID(), userId, stockId);
            jdbc.update("insert into " + schema + ".orders values (?, ?, ?, 'BUY', 'OPEN', 2)",
                    UUID.randomUUID(), userId, stockId);

            Flyway migration = Flyway.configure().dataSource(jdbc.getDataSource()).schemas(schema)
                    .defaultSchema(schema).baselineOnMigrate(true).baselineVersion("0").load();
            jdbc.execute("create table " + schema + ".wallet_transactions "
                    + "(wallet_id uuid not null, type varchar(255) not null, amount numeric(19,4) not null)");
            jdbc.update("insert into " + schema + ".wallet_transactions values (?, 'DEPOSIT', 1.2345)", UUID.randomUUID());
            assertEquals(3, migration.migrate().migrationsExecuted);
            assertEquals(1, jdbc.queryForObject("select count(*) from " + schema
                    + ".wallet_transactions where idempotency_key is null and balance_after is null", Integer.class));
            assertEquals("ACTIVE", jdbc.queryForObject("select status from " + schema + ".stocks", String.class));
            assertEquals(1L, jdbc.queryForObject("select lot_size from " + schema + ".stocks", Long.class));
            String ledger = schema + ".position_ledger";
            assertEquals(2, jdbc.queryForObject("select count(*) from " + ledger, Integer.class));
            assertEquals(7L, jdbc.queryForObject("select owned_delta from " + ledger + " where reference_id = ?",
                    Long.class, portfolioId));
            assertEquals(3L, jdbc.queryForObject("select reserved_delta from " + ledger + " where reference_id = ?",
                    Long.class, activeOrder));
            assertEquals(0, migration.migrate().migrationsExecuted);
        } finally {
            jdbc.execute("drop schema " + schema + " cascade");
        }
    }

    @Test
    void allSubmissionEndpointsEnforceTheSameInstrumentLimits() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User buyer = createTrader("risk-buyer-" + suffix, "5000");
        Stock stock = positionStock(suffix);
        stock.setTickSize(new BigDecimal("0.05"));
        stock.setLotSize(2);
        stock.setMaxOrderQuantity(10);
        stock.setMaxOrderNotional(new BigDecimal("1000"));
        stocks.save(stock);
        HttpClient client = HttpClient.newHttpClient();
        String token = jwt.generateToken(new UserPrinciple(buyer));

        for (String path : java.util.List.of("/api/orders", "/order", "/api/bot/orders")) {
            assertAdmissionRejected(client, path, token, stock, 2, "100.01", "tick size");
            assertAdmissionRejected(client, path, token, stock, 3, "100", "lot size");
            assertAdmissionRejected(client, path, token, stock, 12, "10", "quantity exceeds");
            assertAdmissionRejected(client, path, token, stock, 10, "101", "value exceeds");
            assertAdmissionRejected(client, path, token, stock, 2, "100.00001", "four decimal places");
            assertAdmissionRejected(client, path, token, stock, 0, "100", "quantity");
        }
        assertEquals(0, jdbc.queryForObject("select count(*) from orders where stock_id = ?", Integer.class, stock.getId()));
        assertEquals(0, new BigDecimal("5000").compareTo(wallets.findByUserId(buyer.getId()).orElseThrow().getBalance()));

        String market = """
                {"stockId":"%s","side":"BUY","orderType":"MARKET","quantity":10}
                """.formatted(stock.getId());
        var expensiveMarket = submit(client, "/api/orders", token, UUID.randomUUID(), market);
        assertEquals(400, expensiveMarket.statusCode(), expensiveMarket.body());
        assertTrue(expensiveMarket.body().contains("value exceeds"), expensiveMarket.body());
        assertEquals(400, submit(client, "/api/orders", token, UUID.randomUUID(),
                market.replace("\"quantity\":10", "\"quantity\":2,\"price\":100")).statusCode());
        for (String path : java.util.List.of("/order", "/api/bot/orders")) {
            assertEquals(400, submit(client, path, token, UUID.randomUUID(), market).statusCode());
        }

        String valid = limitBody(stock, 10, "100");
        UUID key = UUID.randomUUID();
        assertEquals(201, submit(client, "/api/orders", token, key, valid).statusCode());
        assertEquals(200, submit(client, "/order", token, key, valid).statusCode());
        assertEquals(409, submit(client, "/order", token, key, limitBody(stock, 8, "100")).statusCode());
        assertEquals(201, submit(client, "/order", token, null, valid).statusCode());
        UUID botKey = UUID.randomUUID();
        assertEquals(200, submit(client, "/api/bot/orders", token, botKey, valid).statusCode());
        assertEquals(200, submit(client, "/api/bot/orders", token, botKey, limitBody(stock, 10, "100.00")).statusCode());
        assertEquals(409, submit(client, "/api/bot/orders", token, botKey, limitBody(stock, 8, "100")).statusCode());
        assertEquals(400, submit(client, "/api/orders", token, null, valid).statusCode());
        assertEquals(400, submit(client, "/api/bot/orders", token, null, valid).statusCode());
    }

    @Test
    void adminHaltCancelsOpenOrdersAndReleasesOnlyTheirRemainders() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User seller = createTrader("halt-seller-" + suffix, "0");
        User buyer = createTrader("halt-buyer-" + suffix, "2000");
        Role role = roles.findByName("ROLE_ADMIN").orElseGet(() -> roles.save(new Role(-1L, "ROLE_ADMIN")));
        User admin = users.save(User.builder().username("admin-" + suffix).email("admin-" + suffix + "@example.invalid")
                .passwordHash("unused").role(role).build());
        Stock stock = positionStock(suffix);
        seedPosition(seller, stock, 10);
        HttpClient client = HttpClient.newHttpClient();
        String buyerToken = jwt.generateToken(new UserPrinciple(buyer));
        String adminToken = jwt.generateToken(new UserPrinciple(admin));
        String adminPath = "/api/admin/stocks/" + stock.getId() + "/status";
        String halt = "{\"status\":\"HALTED\"}";
        assertEquals(403, send(client, "PATCH", adminPath, buyerToken, halt).statusCode());
        assertEquals(403, send(client, "PATCH", adminPath, null, halt).statusCode());
        assertEquals(400, send(client, "PATCH", adminPath, adminToken, "{\"status\":\"UNKNOWN\"}").statusCode());
        assertEquals(400, send(client, "PATCH", adminPath, adminToken, "{}").statusCode());

        UUID bidKey = UUID.randomUUID();
        String bid = limitBody(stock, 5, "90");
        assertEquals(201, submit(client, "/api/orders", buyerToken, bidKey, bid).statusCode());
        assertEquals(201, client.send(positionOrder(seller, stock, "SELL", 8, 110),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        assertEquals(201, client.send(positionOrder(buyer, stock, "BUY", 3, 110),
                HttpResponse.BodyHandlers.discarding()).statusCode());

        UUID botKey = UUID.randomUUID();
        String botAsk = limitBody(stock, 2, "120").replace("BUY", "SELL");
        assertEquals(200, submit(client, "/api/bot/orders", buyerToken, botKey, botAsk).statusCode());
        assertPosition(seller, stock, 7, 5, 2);
        var halted = send(client, "PATCH", adminPath, adminToken, halt);
        assertEquals(200, halted.statusCode(), halted.body());
        JsonMapper json = new JsonMapper();
        var stats = json.readTree(halted.body());
        assertEquals(2, stats.get("cancelledOrders").asInt());
        assertEquals(1, stats.get("cancelledBotOrders").asInt());
        assertPosition(seller, stock, 7, 0, 7);
        assertEquals(0, new BigDecimal("1670").compareTo(wallets.findByUserId(buyer.getId()).orElseThrow().getBalance()));
        assertEquals(OrderStatus.CANCELLED, orders.findByUserIdAndIdempotencyKey(buyer.getId(), bidKey).orElseThrow().getStatus());
        assertEquals(0, json.readTree(send(client, "PATCH", adminPath, adminToken, halt).body())
                .get("cancelledOrders").asInt());
        assertEquals(200, submit(client, "/order", buyerToken, bidKey, bid).statusCode());
        assertEquals("CANCELLED", json.readTree(submit(client, "/api/bot/orders", buyerToken, botKey, botAsk).body())
                .get("status").asText());

        for (String path : java.util.List.of("/api/orders", "/order", "/api/bot/orders")) {
            assertEquals(409, submit(client, path, buyerToken, UUID.randomUUID(), bid).statusCode());
        }
        assertEquals(200, send(client, "PATCH", adminPath, adminToken, "{\"status\":\"INACTIVE\"}").statusCode());
        assertEquals(409, submit(client, "/api/orders", buyerToken, UUID.randomUUID(), bid).statusCode());
        assertEquals(200, send(client, "PATCH", adminPath, adminToken, "{\"status\":\"ACTIVE\"}").statusCode());
        assertEquals(201, submit(client, "/api/orders", buyerToken, UUID.randomUUID(), bid).statusCode());
        assertEquals(1, jdbc.queryForObject("select count(*) from trades where stock_id = ?", Integer.class, stock.getId()));

        var racingBid = client.sendAsync(positionOrder(buyer, stock, "BUY", 1, 89), HttpResponse.BodyHandlers.ofString());
        var racingHalt = client.sendAsync(HttpRequest.newBuilder(URI.create("http://localhost:" + port + adminPath))
                .header("Authorization", "Bearer " + adminToken).header("Content-Type", "application/json")
                .method("PATCH", HttpRequest.BodyPublishers.ofString(halt)).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(200, racingHalt.join().statusCode());
        assertTrue(java.util.Set.of(201, 409).contains(racingBid.join().statusCode()), racingBid.join().body());
        assertEquals(0, json.readTree(send(client, "GET", "/api/orders?openOnly=true", buyerToken, null).body())
                .get("orders").size());
        assertEquals(0, new BigDecimal("1670").compareTo(wallets.findByUserId(buyer.getId()).orElseThrow().getBalance()));
    }

    @Test
    void marketDepthSocketPublishesCommittedChangesAndIsolatesInstruments() throws Exception {
        String suffix = UUID.randomUUID().toString();
        Stock stock = positionStock(suffix);
        Stock other = positionStock("other-" + suffix);
        User buyer = createTrader("depth-buyer-" + suffix, "2000");
        String token = jwt.generateToken(new UserPrinciple(buyer));
        HttpClient client = HttpClient.newHttpClient();
        URI uri = depthSocketUri(stock);

        assertDepthHandshakeRejected(client.newWebSocketBuilder().subprotocols("apex.depth.v1"), uri);
        assertDepthHandshakeRejected(client.newWebSocketBuilder()
                .subprotocols("apex.depth.v1", "bearer.invalid"), uri);
        assertDepthHandshakeRejected(client.newWebSocketBuilder().header("Origin", "https://untrusted.invalid")
                .subprotocols("apex.depth.v1", "bearer." + token), uri);

        var feed = new DepthFeed();
        var otherFeed = new DepthFeed();
        WebSocket socket = openDepthSocket(client, uri, token, feed);
        WebSocket otherSocket = openDepthSocket(client, depthSocketUri(other), token, otherFeed);
        try {
            assertEquals("apex.depth.v1", socket.getSubprotocol());
            assertEquals(stock.getId().toString(), feed.next().get("stockId").asText());
            assertEquals(other.getId().toString(), otherFeed.next().get("stockId").asText());

            UUID bidKey = UUID.randomUUID();
            String bid = limitBody(stock, 6, "100");
            assertEquals(201, submit(client, "/api/orders", token, bidKey, bid).statusCode());
            assertEquals(6, feed.next().get("bids").get(0).get("quantity").asLong());

            String botAsk = limitBody(stock, 2, "100").replace("BUY", "SELL");
            assertEquals(200, submit(client, "/api/bot/orders", token, UUID.randomUUID(), botAsk).statusCode());
            assertEquals(4, feed.next().get("bids").get(0).get("quantity").asLong());

            UUID orderId = orders.findByUserIdAndIdempotencyKey(buyer.getId(), bidKey).orElseThrow().getId();
            transaction.executeWithoutResult(status -> {
                orderService.cancelOrder(orderId, buyer);
                status.setRollbackOnly();
            });
            assertNull(feed.messages.poll(500, TimeUnit.MILLISECONDS));
            var rest = send(client, "GET", "/api/stocks/" + stock.getId() + "/order-book", token, null);
            assertEquals(200, rest.statusCode());
            assertEquals(4, new JsonMapper().readTree(rest.body()).get("bids").get(0).get("quantity").asLong());

            assertEquals(200, send(client, "DELETE", "/order/" + orderId, token, null).statusCode());
            assertEquals(0, feed.next().get("bids").size());
            assertEquals(200, send(client, "DELETE", "/order/" + orderId, token, null).statusCode());
            assertNull(feed.messages.poll(500, TimeUnit.MILLISECONDS));

            assertEquals(200, submit(client, "/api/bot/orders", token, UUID.randomUUID(), botAsk).statusCode());
            assertEquals(2, feed.next().get("asks").get(0).get("quantity").asLong());
            orderService.changeTradingStatus(stock.getId(), Stock.TradingStatus.HALTED);
            assertEquals(0, feed.next().get("asks").size());
            assertNull(otherFeed.messages.poll(250, TimeUnit.MILLISECONDS));
        } finally {
            socket.abort();
            otherSocket.abort();
        }

        var reconnected = new DepthFeed();
        WebSocket newest = openDepthSocket(client, uri, token, reconnected);
        try {
            var snapshot = reconnected.next();
            assertEquals(0, snapshot.get("bids").size());
            assertEquals(0, snapshot.get("asks").size());
        } finally {
            newest.abort();
        }
    }

    private URI depthSocketUri(Stock stock) {
        return URI.create("ws://localhost:" + port + "/api/market-depth?stockId=" + stock.getId());
    }

    private WebSocket openDepthSocket(HttpClient client, URI uri, String token, DepthFeed feed) throws Exception {
        return client.newWebSocketBuilder().header("Origin", "http://localhost:5173")
                .subprotocols("apex.depth.v1", "bearer." + token)
                .buildAsync(uri, feed).get(10, TimeUnit.SECONDS);
    }

    private void assertDepthHandshakeRejected(WebSocket.Builder builder, URI uri) {
        var exception = assertThrows(java.util.concurrent.ExecutionException.class,
                () -> builder.buildAsync(uri, new DepthFeed()).get(10, TimeUnit.SECONDS));
        var rejected = assertInstanceOf(WebSocketHandshakeException.class, exception.getCause());
        assertEquals(403, rejected.getResponse().statusCode());
    }

    private static class DepthFeed implements WebSocket.Listener {
        private final LinkedBlockingQueue<String> messages = new LinkedBlockingQueue<>();
        private final StringBuilder frame = new StringBuilder();

        @Override
        public CompletionStage<?> onText(WebSocket socket, CharSequence data, boolean last) {
            frame.append(data);
            if (last) {
                messages.add(frame.toString());
                frame.setLength(0);
            }
            socket.request(1);
            return null;
        }

        JsonNode next() throws InterruptedException {
            String message = messages.poll(10, TimeUnit.SECONDS);
            assertNotNull(message, "Expected market depth snapshot");
            return new JsonMapper().readTree(message);
        }
    }

    @Test
    void tradingHoursRejectNewOrdersAndAllowReplayAfterClose() throws Exception {
        String suffix = UUID.randomUUID().toString();
        User trader = createTrader("session-trader-" + suffix, "1000");
        Stock stock = positionStock(suffix);
        seedPosition(trader, stock, 4);
        HttpClient client = HttpClient.newHttpClient();
        String token = jwt.generateToken(new UserPrinciple(trader));
        String bid = limitBody(stock, 2, "100");
        String ask = bid.replace("BUY", "SELL");
        UUID acceptedKey = UUID.randomUUID();

        when(tradingClock.instant()).thenReturn(Instant.parse("2026-12-21T03:44:59Z"));
        assertMarketClosed(submit(client, "/api/orders", token, acceptedKey, bid));

        when(tradingClock.instant()).thenReturn(Instant.parse("2026-12-21T03:45:00Z"));
        var accepted = submit(client, "/api/orders", token, acceptedKey, bid);
        assertEquals(201, accepted.statusCode(), accepted.body());

        when(tradingClock.instant()).thenReturn(Instant.parse("2026-12-21T10:00:00Z"));
        assertMarketClosed(submit(client, "/api/orders", token, UUID.randomUUID(), bid));
        assertMarketClosed(submit(client, "/api/orders", token, UUID.randomUUID(), ask));
        assertMarketClosed(submit(client, "/order", token, UUID.randomUUID(), ask));
        assertMarketClosed(submit(client, "/api/bot/orders", token, UUID.randomUUID(), ask));

        var replay = submit(client, "/api/orders", token, acceptedKey, bid);
        assertEquals(200, replay.statusCode(), replay.body());
        var json = new JsonMapper();
        assertEquals(json.readTree(accepted.body()).get("id"), json.readTree(replay.body()).get("id"));
        assertEquals(0, new BigDecimal("800").compareTo(wallets.findByUserId(trader.getId()).orElseThrow().getBalance()));
        assertPosition(trader, stock, 4, 0, 4);
        assertEquals(0, jdbc.queryForObject("select count(*) from trades where stock_id = ?", Integer.class, stock.getId()));
    }

    private void assertMarketClosed(HttpResponse<String> response) {
        assertEquals(409, response.statusCode(), response.body());
        assertEquals("Market is closed. Trading is available from 09:15 to 15:30 IST.",
                new JsonMapper().readTree(response.body()).get("errorMessage").asText());
    }

    private void assertAdmissionRejected(HttpClient client, String path, String token, Stock stock,
                                         int quantity, String price, String message) throws Exception {
        var response = submit(client, path, token, UUID.randomUUID(), limitBody(stock, quantity, price));
        assertEquals(400, response.statusCode(), path + " " + response.body());
        assertTrue(response.body().contains(message), path + " " + response.body());
    }

    private String limitBody(Stock stock, int quantity, String price) {
        return """
                {"stockId":"%s","side":"BUY","orderType":"LIMIT","quantity":%d,"price":%s}
                """.formatted(stock.getId(), quantity, price);
    }

    private HttpResponse<String> submit(HttpClient client, String path, String token, UUID key, String body)
            throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + token)
                .header("X-Simulator-Key", "integration-test-key")
                .POST(HttpRequest.BodyPublishers.ofString(body));
        if (key != null) builder.header("Idempotency-Key", key.toString());
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void fundingRetryReturnsOriginalBalanceAndRejectsPayloadChanges() throws Exception {
        User user = createTrader("funding-retry-" + UUID.randomUUID(), "100");
        HttpClient client = HttpClient.newHttpClient();
        UUID key = UUID.randomUUID();
        assertDepositBalance("125.30", client.send(fundingRequest(user, key, "{\"amount\":\"25.30\"}"),
                HttpResponse.BodyHandlers.ofString()));
        assertDepositBalance("126.30", client.send(fundingRequest(user, UUID.randomUUID(), "{\"amount\":1}"),
                HttpResponse.BodyHandlers.ofString()));

        assertDepositBalance("125.30", client.send(fundingRequest(user, key, "{\"amount\":25.3}"),
                HttpResponse.BodyHandlers.ofString()));
        assertEquals(409, client.send(fundingRequest(user, key, "{\"amount\":25.31}"),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        assertEquals(400, client.send(fundingRequest(user, key, "{\"amount\":25.30,\"currency\":\"USD\"}"),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        assertEquals(400, client.send(fundingRequest(user, null, "{\"amount\":25.30}"),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        assertWalletFunding(user, "126.30", 2);
    }

    @Test
    void concurrentFundingRetriesMutateWalletOnceAndDatabaseRejectsDuplicateReceipt() {
        User user = createTrader("funding-concurrent-" + UUID.randomUUID(), "100");
        HttpClient client = HttpClient.newHttpClient();
        UUID key = UUID.randomUUID();
        var request = fundingRequest(user, key, "{\"amount\":50.05}");
        var retries = java.util.stream.IntStream.range(0, 8)
                .mapToObj(index -> client.sendAsync(request, HttpResponse.BodyHandlers.ofString())).toList();
        for (var retry : retries) {
            assertDepositBalance("150.05", retry.join());
        }
        assertWalletFunding(user, "150.05", 1);

        UUID walletId = wallets.findByUserId(user.getId()).orElseThrow().getId();
        assertThrows(org.springframework.dao.DuplicateKeyException.class, () -> jdbc.update("""
                insert into wallet_transactions (id, wallet_id, type, amount, idempotency_key, balance_after, created_at)
                values (?, ?, 'DEPOSIT', 50.05, ?, 150.05, now())
                """, UUID.randomUUID(), walletId, key));
        assertWalletFunding(user, "150.05", 1);
    }

    @Test
    void fundingValidatesLimitsAndPrecisionAndIncludesReservedCashInCap() throws Exception {
        User user = createTrader("funding-limits-" + UUID.randomUUID(), "1900");
        Stock stock = positionStock(UUID.randomUUID().toString());
        HttpClient client = HttpClient.newHttpClient();
        assertEquals(201, client.send(positionOrder(user, stock, "BUY", 5, 100),
                HttpResponse.BodyHandlers.discarding()).statusCode());

        for (String amount : java.util.List.of("0", "-5", "0.09", "1000.01", "1.001", "20.000")) {
            var result = client.send(fundingRequest(user, UUID.randomUUID(), "{\"amount\":" + amount + "}"),
                    HttpResponse.BodyHandlers.ofString());
            assertEquals(400, result.statusCode(), amount + " " + result.body());
        }
        assertEquals(409, client.send(fundingRequest(user, UUID.randomUUID(), "{\"amount\":100.01}"),
                HttpResponse.BodyHandlers.discarding()).statusCode());
        assertWalletFunding(user, "1400", 0);

        assertDepositBalance("1400.10", client.send(fundingRequest(user, UUID.randomUUID(), "{\"amount\":0.10}"),
                HttpResponse.BodyHandlers.ofString()));
        assertDepositBalance("1500.00", client.send(fundingRequest(user, UUID.randomUUID(), "{\"amount\":99.90}"),
                HttpResponse.BodyHandlers.ofString()));
        assertWalletFunding(user, "1500", 2);
        var capped = client.send(fundingRequest(user, UUID.randomUUID(), "{\"amount\":0.10}"),
                HttpResponse.BodyHandlers.ofString());
        assertEquals(409, capped.statusCode(), capped.body());
    }

    @Test
    void concurrentDistinctFundingRequestsCannotExceedBalanceCap() {
        User user = createTrader("funding-cap-race-" + UUID.randomUUID(), "1900");
        HttpClient client = HttpClient.newHttpClient();
        var first = client.sendAsync(fundingRequest(user, UUID.randomUUID(), "{\"amount\":100}"),
                HttpResponse.BodyHandlers.ofString());
        var second = client.sendAsync(fundingRequest(user, UUID.randomUUID(), "{\"amount\":100}"),
                HttpResponse.BodyHandlers.ofString());
        var statuses = java.util.stream.Stream.of(first.join(), second.join()).map(HttpResponse::statusCode).sorted().toList();
        assertEquals(java.util.List.of(200, 409), statuses);
        assertWalletFunding(user, "2000", 1);
    }

    @Test
    void fundingRollbackRemovesBothCreditAndReceiptAndPermitsRetry() throws Exception {
        User user = createTrader("funding-rollback-" + UUID.randomUUID(), "100");
        UUID key = UUID.randomUUID();
        transaction.executeWithoutResult(status -> {
            assertEquals(0, new BigDecimal("110.25").compareTo(walletService.deposit(new BigDecimal("10.25"), key, user)));
            wallets.flush();
            assertWalletFunding(user, "110.25", 1);
            status.setRollbackOnly();
        });

        assertWalletFunding(user, "100", 0);
        var result = HttpClient.newHttpClient().send(fundingRequest(user, key, "{\"amount\":10.25}"),
                HttpResponse.BodyHandlers.ofString());
        assertDepositBalance("110.25", result);
        assertWalletFunding(user, "110.25", 1);
    }

    private HttpRequest fundingRequest(User user, UUID key, String payload) {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/wallet/deposit"))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + jwt.generateToken(new UserPrinciple(user)));
        if (key != null) builder.header("Idempotency-Key", key.toString());
        return builder.POST(HttpRequest.BodyPublishers.ofString(payload)).build();
    }

    private void assertDepositBalance(String expected, HttpResponse<String> response) {
        assertEquals(200, response.statusCode(), response.body());
        assertEquals(0, new BigDecimal(expected).compareTo(new BigDecimal(response.body())), response.body());
    }

    private void assertWalletFunding(User user, String expectedBalance, int expectedReceipts) {
        var wallet = wallets.findByUserId(user.getId()).orElseThrow();
        assertEquals(0, new BigDecimal(expectedBalance).compareTo(wallet.getBalance()));
        assertEquals(expectedReceipts, jdbc.queryForObject("select count(*) from wallet_transactions where wallet_id = ?",
                Integer.class, wallet.getId()));
    }

    private Stock positionStock(String suffix) {
        return stocks.save(Stock.builder().symbol("LEDGER-" + suffix).companyName("Position ledger test")
                .totalShares(100L).status("ACTIVE").currentPrice(new BigDecimal("100")).build());
    }

    private void seedPosition(User user, Stock stock, long quantity) {
        UUID id = UUID.randomUUID();
        jdbc.update("insert into portfolios (id, user_id, stock_id, quantity, average_buy_price) values (?, ?, ?, ?, ?)",
                id, user.getId(), stock.getId(), quantity, new BigDecimal("80"));
        jdbc.update("""
                insert into position_ledger (user_id, stock_id, entry_type, reference_id, owned_delta, reserved_delta)
                values (?, ?, 'OPENING', ?, ?, 0)
                """, user.getId(), stock.getId(), id, quantity);
    }

    private HttpRequest positionOrder(User user, Stock stock, String side, int quantity, int price) {
        return orderRequest(user, UUID.randomUUID(), """
                {"stockId":"%s","side":"%s","orderType":"LIMIT","quantity":%d,"price":%d}
                """.formatted(stock.getId(), side, quantity, price));
    }

    private int postingCount(User user, Stock stock) {
        return jdbc.queryForObject("select count(*) from position_ledger where user_id = ? and stock_id = ?",
                Integer.class, user.getId(), stock.getId());
    }

    private void assertPosition(User user, Stock stock, long owned, long reserved, long available) {
        var position = positionLedger.reconcile(user.getId()).stream()
                .filter(row -> row.stockId().equals(stock.getId())).findFirst().orElseThrow();
        assertEquals(owned, position.ledgerOwned());
        assertEquals(reserved, position.ledgerReserved());
        assertEquals(available, position.ledgerAvailable());
        assertTrue(position.consistent(), position.toString());
    }

    private void assertCashAndEquity(JsonMapper json, HttpResponse<String> response, String available, String reserved) {
        assertEquals(200, response.statusCode(), response.body());
        JsonNode dashboard = json.readTree(response.body());
        assertEquals(0, new BigDecimal(available).compareTo(dashboard.get("availableBalance").decimalValue()));
        assertEquals(0, new BigDecimal(reserved).compareTo(dashboard.get("reservedCash").decimalValue()));
        assertEquals(0, new BigDecimal("1000").compareTo(dashboard.get("portfolioValue").decimalValue()));
    }

    private HttpResponse<String> send(HttpClient client, String method, String path, String token, String body)
            throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json");
        if (token != null) builder.header("Authorization", "Bearer " + token);
        return client.send(builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private User createTrader(String username, String balance) {
        User user = users.save(User.builder().username(username).email(username + "@example.invalid")
                .passwordHash("unused").build());
        wallets.save(Wallet.builder().user(user).balance(new BigDecimal(balance)).build());
        return user;
    }

    private HttpRequest orderRequest(User user, Stock stock, UUID key, String side, int price) {
        return orderRequest(user, key, """
                {"stockId":"%s","side":"%s","orderType":"LIMIT","quantity":5,"price":%d}
                """.formatted(stock.getId(), side, price));
    }

    private HttpRequest orderRequest(User user, UUID key, String body) {
        return orderRequest(jwt.generateToken(new UserPrinciple(user)), key, body);
    }

    private HttpRequest orderRequest(String token, UUID key, String body) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/orders"))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", key.toString())
                .POST(HttpRequest.BodyPublishers.ofString(body)).build();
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
