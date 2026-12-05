package com.example.demo.Repository;

import com.example.demo.entity.Trade;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.UUID;
import java.util.List;
import java.time.Instant;

@Repository
public interface TradeRepo extends JpaRepository<Trade, UUID> {
    @EntityGraph(attributePaths = "stock")
    List<Trade> findTop20ByBuyerOrSellerOrderByTradeTimeDescIdDesc(
            com.example.demo.entity.User buyer, com.example.demo.entity.User seller);

    List<Trade> findTop100ByStockIdOrderByTradeTimeDescIdDesc(UUID stockId);

    interface Bar {
        long getBucket();
        BigDecimal getOpen();
        BigDecimal getHigh();
        BigDecimal getLow();
        BigDecimal getClose();
        BigDecimal getVolume();
    }

    @Query(nativeQuery = true, value = """
            WITH fills AS (
                SELECT date_bin(make_interval(secs => :seconds), trade_time,
                                timestamptz '1970-01-01 00:00:00+00') AS bucket_start,
                       trade_time, id, price, quantity
                FROM trades
                WHERE stock_id = :stockId AND trade_time >= :from AND trade_time < :to
            ), ranked AS (
                SELECT bucket_start, price, quantity,
                       row_number() OVER sequence AS position_in_bar,
                       count(*) OVER sequence AS bar_size
                FROM fills
                WINDOW sequence AS (PARTITION BY bucket_start ORDER BY trade_time, id
                                    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
            )
            SELECT cast(extract(epoch FROM bucket_start) AS bigint) AS bucket,
                   max(price) FILTER (WHERE position_in_bar = 1) AS open,
                   max(price) AS high, min(price) AS low,
                   max(price) FILTER (WHERE position_in_bar = bar_size) AS close,
                   sum(quantity) AS volume
            FROM ranked GROUP BY bucket_start ORDER BY bucket_start
            """)
    List<Bar> aggregateCandles(UUID stockId, Instant from, Instant to, int seconds);
}
