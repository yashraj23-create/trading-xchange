import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.LongAdder;

public final class BotOrderGenerator {
    private static final BigDecimal MIN_PRICE = new BigDecimal("0.01");
    private static final ObjectMapper JSON = JsonMapper.builder().build();

    record Stock(UUID id, String symbol, BigDecimal price) {}
    record Order(UUID stockId, String side, String orderType, BigDecimal price, int quantity) {}

    record Settings(URI exchange, String key, int rate, int concurrency, int tickMillis,
                    int minQuantity, int maxQuantity, double deviation, double buyProbability,
                    int refreshSeconds, int retries, int retryDelayMillis, long maxOrders) {
        static Settings load(Properties local) {
            String key = System.getenv().getOrDefault("SIMULATOR_API_KEY", local.getProperty("simulator.api-key"));
            if (key == null || key.isBlank()) {
                throw new IllegalArgumentException("Set SIMULATOR_API_KEY");
            }
            URI exchange = URI.create(System.getProperty("simulator.url", "http://localhost:8080")
                    .replaceAll("/+$", "") + "/");
            if (exchange.getHost() == null || exchange.getQuery() != null || exchange.getFragment() != null
                    || !List.of("http", "https").contains(exchange.getScheme())) {
                throw new IllegalArgumentException("simulator.url must be an HTTP or HTTPS base URL");
            }
            int min = integer("minQuantity", 1, 1);
            int max = integer("maxQuantity", 50, min);
            return new Settings(exchange, key, integer("rate", 20, 1), integer("concurrency", 8, 1),
                    integer("tickMillis", 50, 1), min, max, decimal("deviationPercent", 2, 0, 99) / 100,
                    decimal("buyProbability", 0.5, 0, 1), integer("refreshSeconds", 60, 1),
                    integer("retries", 2, 0), integer("retryDelayMillis", 250, 0),
                    integer("maxOrders", 0, 0));
        }

        private static int integer(String name, int fallback, int minimum) {
            int value = Integer.parseInt(System.getProperty("simulator." + name, Integer.toString(fallback)));
            if (value < minimum) {
                throw new IllegalArgumentException("simulator." + name + " must be at least " + minimum);
            }
            return value;
        }

        private static double decimal(String name, double fallback, double minimum, double maximum) {
            double value = Double.parseDouble(System.getProperty("simulator." + name, Double.toString(fallback)));
            if (!Double.isFinite(value) || value < minimum || value > maximum) {
                throw new IllegalArgumentException("Invalid simulator." + name);
            }
            return value;
        }
    }

    private static final class StockCounts {
        final LongAdder buys = new LongAdder();
        final LongAdder sells = new LongAdder();
    }

    private final Settings settings;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ExecutorService workers;
    private final Semaphore slots;
    private final AtomicBoolean stopped = new AtomicBoolean();
    private final CountDownLatch stopSignal = new CountDownLatch(1);
    private final LongAdder generated = new LongAdder();
    private final LongAdder accepted = new LongAdder();
    private final LongAdder rejected = new LongAdder();
    private final LongAdder failed = new LongAdder();
    private final LongAdder buys = new LongAdder();
    private final LongAdder sells = new LongAdder();
    private final Map<String, StockCounts> byStock = new ConcurrentHashMap<>();
    private volatile List<Stock> stocks = List.of();
    private long cursor;

    BotOrderGenerator(Settings settings) {
        this.settings = settings;
        workers = Executors.newFixedThreadPool(settings.concurrency());
        slots = new Semaphore(settings.concurrency());
    }

    public static void main(String[] args) throws InterruptedException, IOException {
        Path root = Path.of("").toAbsolutePath();
        if (root.endsWith("simulator")) {
            root = root.getParent();
        }
        Path config = root.resolve("config/application.properties");
        Properties local = new Properties();
        if (Files.isRegularFile(config)) {
            try (var input = Files.newInputStream(config)) {
                local.load(input);
            }
        }
        String enabled = System.getenv().getOrDefault("SIMULATOR_ENABLED",
                local.getProperty("simulator.enabled", "false"));
        if (!Boolean.parseBoolean(System.getProperty("simulator.enabled", enabled))) {
            System.out.println("Simulator disabled. Set -Dsimulator.enabled=true to run.");
            return;
        }
        new BotOrderGenerator(Settings.load(local)).run();
    }

    void run() throws InterruptedException {
        var refresh = Executors.newSingleThreadScheduledExecutor();
        var producer = Executors.newSingleThreadScheduledExecutor();
        Thread shutdown = new Thread(this::stop, "simulator-shutdown");
        Runtime.getRuntime().addShutdownHook(shutdown);
        try {
            refresh.scheduleWithFixedDelay(this::refreshStocks, 0, settings.refreshSeconds(), TimeUnit.SECONDS);
            producer.scheduleWithFixedDelay(this::tick, 0, settings.tickMillis(), TimeUnit.MILLISECONDS);
            long previousCount = 0;
            long previousTime = System.nanoTime();
            while (!stopSignal.await(10, TimeUnit.SECONDS)) {
                long now = System.nanoTime();
                long count = generated.sum();
                report((count - previousCount) * 1_000_000_000.0 / (now - previousTime));
                previousCount = count;
                previousTime = now;
            }
        } finally {
            producer.shutdownNow();
            refresh.shutdownNow();
            producer.awaitTermination(5, TimeUnit.SECONDS);
            workers.shutdown();
            drainWorkers();
            report(0);
            try {
                Runtime.getRuntime().removeShutdownHook(shutdown);
            } catch (IllegalStateException ignored) {
                // During shutdown, Java no longer lets us remove the hook.
            }
        }
    }

    private void stop() {
        if (stopped.compareAndSet(false, true)) {
            stopSignal.countDown();
        }
        workers.shutdown();
        try {
            drainWorkers();
        } catch (InterruptedException ex) {
            workers.shutdownNow();
            Thread.currentThread().interrupt();
        }
    }

    private void drainWorkers() throws InterruptedException {
        if (!workers.awaitTermination(15, TimeUnit.SECONDS)) {
            workers.shutdownNow();
        }
    }

    void refreshStocks() {
        try {
            slots.acquire();
            try {
                var response = client.send(request("api/stocks").GET().build(), HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() != 200) {
                    throw new IOException("HTTP " + response.statusCode());
                }
                stocks = parseStocks(response.body());
            } finally {
                slots.release();
            }
        } catch (IOException | IllegalArgumentException ex) {
            System.err.println("Stock refresh failed: " + ex.getMessage());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    static List<Stock> parseStocks(String body) throws IOException {
        JsonNode root = JSON.readTree(body);
        if (root == null || !root.isArray()) {
            throw new IOException("Stock response must be an array");
        }
        List<Stock> discovered = new ArrayList<>();
        for (JsonNode row : root) {
            UUID id = UUID.fromString(row.path("id").asText());
            String symbol = row.path("symbol").asText();
            JsonNode current = row.path("currentPrice");
            BigDecimal price = current.isNumber() || current.isTextual()
                    ? new BigDecimal(current.asText()) : BigDecimal.ZERO;
            if (price.signum() <= 0) {
                price = new BigDecimal(System.getProperty("simulator.reference." + symbol, "0"));
            }
            if (price.compareTo(MIN_PRICE) < 0) {
                System.err.println("No valid reference price for " + symbol);
                continue;
            }
            discovered.add(new Stock(id, symbol, price));
        }
        discovered.sort(Comparator.comparing(Stock::id));
        return List.copyOf(discovered);
    }

    // Each order uses one credit. Cap the balance so busy workers cannot build up a backlog.
    private double credits;
    private long lastTick = System.nanoTime();

    private void tick() {
        long now = System.nanoTime();
        double cap = Math.ceil((double) settings.rate() * settings.tickMillis() / 1000) + 1;
        credits = Math.min(cap, credits + (now - lastTick) * settings.rate() / 1_000_000_000.0);
        lastTick = now;
        List<Stock> available = stocks;
        while (!stopped.get() && !available.isEmpty() && credits >= 1
                && !slots.hasQueuedThreads() && slots.tryAcquire()) {
            credits--;
            Stock stock = available.get(Math.floorMod(cursor++, available.size()));
            Order order = generate(stock, settings);
            generated.increment();
            StockCounts counts = byStock.computeIfAbsent(stock.symbol(), ignored -> new StockCounts());
            if (order.side().equals("BUY")) {
                counts.buys.increment();
                buys.increment();
            } else {
                counts.sells.increment();
                sells.increment();
            }
            try {
                workers.execute(() -> {
                    try {
                        submit(order, UUID.randomUUID());
                    } finally {
                        slots.release();
                    }
                });
            } catch (java.util.concurrent.RejectedExecutionException ex) {
                slots.release();
                failed.increment();
                return;
            }
            if (settings.maxOrders() > 0 && generated.sum() >= settings.maxOrders()) {
                stopped.set(true);
                stopSignal.countDown();
                return;
            }
        }
    }

    static Order generate(Stock stock, Settings settings) {
        ThreadLocalRandom random = ThreadLocalRandom.current();
        String side = random.nextDouble() < settings.buyProbability() ? "BUY" : "SELL";
        double offset = (2 * random.nextDouble() - 1) * settings.deviation();
        BigDecimal price = stock.price().multiply(BigDecimal.valueOf(1 + offset))
                .setScale(4, RoundingMode.HALF_UP).max(MIN_PRICE);
        int quantity = (int) random.nextLong(settings.minQuantity(), (long) settings.maxQuantity() + 1);
        return new Order(stock.id(), side, "LIMIT", price, quantity);
    }

    private void submit(Order order, UUID id) {
        try {
            // Reuse the same request so retries keep the original order key.
            HttpRequest request = request("api/bot/orders")
                    .header("Content-Type", "application/json")
                    .header("Idempotency-Key", id.toString())
                    .POST(HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(order))).build();
            for (int attempt = 0; attempt <= settings.retries(); attempt++) {
                try {
                    int status = client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
                    if (status >= 200 && status < 300) {
                        accepted.increment();
                        return;
                    }
                    if (status != 429 && status < 500) {
                        rejected.increment();
                        return;
                    }
                    if (status == 429 && attempt == settings.retries()) {
                        rejected.increment();
                        return;
                    }
                } catch (IOException ex) {
                    if (attempt == settings.retries()) {
                        break;
                    }
                }
                if (attempt < settings.retries()) {
                    Thread.sleep(settings.retryDelayMillis());
                }
            }
        } catch (IOException ex) {
            System.err.println("Cannot serialize order: " + ex.getMessage());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
        failed.increment();
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(settings.exchange().resolve(path)).timeout(Duration.ofSeconds(5))
                .header("Accept", "application/json")
                .header("X-Simulator-Key", settings.key())
                .header("ngrok-skip-browser-warning", "true");
    }

    private void report(double rate) {
        System.out.printf("generated=%d accepted=%d rejected=%d failed=%d buy=%d sell=%d rate=%.1f/s active=%d%n",
                generated.sum(), accepted.sum(), rejected.sum(), failed.sum(), buys.sum(), sells.sum(),
                rate, stocks.size());
        byStock.keySet().stream().sorted().forEach(symbol -> {
            StockCounts counts = byStock.get(symbol);
            System.out.printf("  %s buy=%d sell=%d%n", symbol, counts.buys.sum(), counts.sells.sum());
        });
    }
}
