package com.example.demo;

import com.example.demo.Repository.OrderRepo;
import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.UserRepo;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.entity.Stock;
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
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

@EnabledIfEnvironmentVariable(named = "RUN_ORDER_POSTGRES_TEST", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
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
