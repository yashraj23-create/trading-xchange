import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BotOrderGeneratorTest {
    @Test
    @Timeout(20)
    void discoversAllStocksAndRetriesUsingTheSameKey() throws Exception {
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();
        UUID third = UUID.randomUUID();
        String stocks = """
                [{"id":"%s","symbol":"AAA","currentPrice":100},
                 {"id":"%s","symbol":"BBB","currentPrice":200},
                 {"id":"%s","symbol":"CCC","currentPrice":300}]
                """.formatted(first, second, third);
        Map<UUID, AtomicInteger> counts = new ConcurrentHashMap<>();
        Map<String, AtomicInteger> attempts = new ConcurrentHashMap<>();
        ObjectMapper json = new ObjectMapper();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        try {
            server.createContext("/api/stocks", exchange -> {
                byte[] response = stocks.getBytes(StandardCharsets.UTF_8);
                try (exchange) {
                    exchange.sendResponseHeaders(200, response.length);
                    exchange.getResponseBody().write(response);
                }
            });
            server.createContext("/api/bot/orders", exchange -> {
                try (exchange) {
                    String key = exchange.getRequestHeaders().getFirst("Idempotency-Key");
                    var order = json.readTree(exchange.getRequestBody());
                    UUID id = UUID.fromString(order.get("stockId").asText());
                    int attempt = attempts.computeIfAbsent(key, ignored -> new AtomicInteger())
                            .incrementAndGet();
                    if (attempt == 1) {
                        exchange.sendResponseHeaders(503, -1);
                    } else {
                        counts.computeIfAbsent(id, ignored -> new AtomicInteger()).incrementAndGet();
                        exchange.sendResponseHeaders(200, -1);
                    }
                }
            });
            server.start();
            URI base = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/");
            new BotOrderGenerator(new BotOrderGenerator.Settings(base, "test-key", 50, 2, 10,
                    1, 5, 0.02, 0.5, 60, 1, 0, 6)).run();
        } finally {
            server.stop(0);
        }
        assertEquals(3, counts.size());
        counts.values().forEach(count -> assertEquals(2, count.get()));
        assertEquals(6, attempts.size());
        attempts.values().forEach(count -> assertEquals(2, count.get()));
    }

    @Test
    void pricesStayNearEachStocksReferenceAndSidesAreConfigurable() {
        for (double buyProbability : new double[] {0, 1}) {
            var settings = new BotOrderGenerator.Settings(URI.create("http://localhost/"), "test-key",
                    1, 1, 10, 3, 7, 0.02, buyProbability, 60, 0, 0, 0);
            var stock = new BotOrderGenerator.Stock(UUID.randomUUID(), "AAA", new BigDecimal("200"));
            for (int i = 0; i < 100; i++) {
                var order = BotOrderGenerator.generate(stock, settings);
                assertEquals(buyProbability == 1 ? "BUY" : "SELL", order.side());
                assertTrue(order.quantity() >= 3 && order.quantity() <= 7);
                assertTrue(order.price().compareTo(new BigDecimal("196")) >= 0);
                assertTrue(order.price().compareTo(new BigDecimal("204")) <= 0);
            }
        }
    }
}
