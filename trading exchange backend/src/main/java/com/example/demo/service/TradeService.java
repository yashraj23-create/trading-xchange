package com.example.demo.service;

import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.TradeRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TradeService {
    private final TradeRepo tradeRepo;
    private final StockRepo stockRepo;

    public enum Origin { USER, SIMULATOR }

    public record Execution(UUID id, BigDecimal price, long quantity, Instant time,
                            Origin buyOrigin, Origin sellOrigin) {}

    public record Candle(Instant start, BigDecimal open, BigDecimal high, BigDecimal low,
                         BigDecimal close, BigDecimal volume) {}

    public record CandleResponse(Instant timestamp, BigDecimal open, BigDecimal high,
                                 BigDecimal low, BigDecimal close, BigDecimal volume) {}

    private static final Map<String, Integer> INTERVALS = Map.of(
            "1m", 60, "5m", 300, "15m", 900, "1h", 3600, "1d", 86400);

    @Transactional(readOnly = true)
    public List<CandleResponse> history(UUID stockId, String interval, Instant from, Instant to) {
        Integer seconds = INTERVALS.get(interval);
        if (seconds == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use 1m, 5m, 15m, 1h or 1d");
        }
        if (!from.isBefore(to) || Duration.between(from, to).compareTo(Duration.ofSeconds(1000L * seconds)) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request a positive range of at most 1000 intervals");
        }
        requireStock(stockId);
        return aggregate(stockId, from, to, seconds);
    }

    @Transactional(readOnly = true)
    public List<Execution> trades(UUID stockId) {
        requireStock(stockId);
        return tradeRepo.findTop100ByStockIdOrderByTradeTimeDescIdDesc(stockId).stream()
                .map(trade -> new Execution(trade.getId(), trade.getPrice(), trade.getQuantity(),
                        trade.getTradeTime(), trade.getBuyer() == null ? Origin.SIMULATOR : Origin.USER,
                        trade.getSeller() == null ? Origin.SIMULATOR : Origin.USER))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Candle> candles(UUID stockId, int intervalMinutes, int limit) {
        if (intervalMinutes < 1 || intervalMinutes > 1440 || limit < 1 || limit > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid candle interval or limit");
        }
        requireStock(stockId);
        long interval = intervalMinutes * 60L;
        Instant now = Instant.now();
        long currentBucket = bucketStart(now, interval);
        Instant from = Instant.ofEpochSecond(currentBucket - (limit - 1L) * interval);
        return aggregate(stockId, from, now, intervalMinutes * 60).stream()
                .map(c -> new Candle(c.timestamp(), c.open(), c.high(), c.low(), c.close(), c.volume()))
                .toList();
    }

    private static long bucketStart(Instant time, long interval) {
        return Math.floorDiv(time.getEpochSecond(), interval) * interval;
    }

    private List<CandleResponse> aggregate(UUID stockId, Instant from, Instant to, int seconds) {
        return tradeRepo.aggregateCandles(stockId, from, to, seconds).stream()
                .map(row -> new CandleResponse(Instant.ofEpochSecond(row.getBucket()), row.getOpen(),
                        row.getHigh(), row.getLow(), row.getClose(), row.getVolume()))
                .toList();
    }

    private void requireStock(UUID stockId) {
        if (!stockRepo.existsById(stockId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock not found");
        }
    }
}
