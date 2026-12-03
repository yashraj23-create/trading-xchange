package com.example.demo.Repository;

import com.example.demo.entity.Trade;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.List;
import java.time.Instant;

@Repository
public interface TradeRepo extends JpaRepository<Trade, UUID> {
    @EntityGraph(attributePaths = "stock")
    List<Trade> findTop20ByBuyerOrSellerOrderByTradeTimeDescIdDesc(
            com.example.demo.entity.User buyer, com.example.demo.entity.User seller);

    List<Trade> findTop100ByStockIdOrderByTradeTimeDescIdDesc(UUID stockId);

    @Query("""
            select t from Trade t
            where t.stock.id = :stockId and t.tradeTime >= :from and t.tradeTime < :to
            order by t.tradeTime asc, t.id asc
            """)
    java.util.stream.Stream<Trade> streamForCandles(UUID stockId, Instant from, Instant to);
}
