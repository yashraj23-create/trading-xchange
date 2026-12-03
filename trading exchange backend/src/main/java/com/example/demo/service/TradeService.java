package com.example.demo.service;

import com.example.demo.Repository.StockRepo;
import com.example.demo.Repository.TradeRepo;
import com.example.demo.entity.Trade;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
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
                         BigDecimal close, BigDecimal volume) {
        Candle add(Trade trade) {
            BigDecimal price = trade.getPrice();
            return new Candle(start, open, high.max(price), low.min(price), price,
                    volume.add(BigDecimal.valueOf(trade.getQuantity())));
        }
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
        Map<Long, Candle> candles = new LinkedHashMap<>();
        try (var executions = tradeRepo.streamForCandles(stockId, from, now)) {
            executions.forEachOrdered(trade -> {
                long start = bucketStart(trade.getTradeTime(), interval);
                candles.compute(start, (key, candle) -> candle == null ? firstCandle(start, trade) : candle.add(trade));
            });
        }
        return List.copyOf(candles.values());
    }

    private static long bucketStart(Instant time, long interval) {
        return Math.floorDiv(time.getEpochSecond(), interval) * interval;
    }

    private static Candle firstCandle(long start, Trade trade) {
        BigDecimal price = trade.getPrice();
        return new Candle(Instant.ofEpochSecond(start), price, price, price, price,
                BigDecimal.valueOf(trade.getQuantity()));
    }

    private void requireStock(UUID stockId) {
        if (!stockRepo.existsById(stockId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock not found");
        }
    }
}
