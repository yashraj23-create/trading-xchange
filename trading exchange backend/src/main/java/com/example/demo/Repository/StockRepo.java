package com.example.demo.Repository;

import com.example.demo.entity.Stock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.Optional;
import java.util.List;

@Repository
public interface StockRepo extends JpaRepository<Stock, UUID> {
    interface Quote {
        UUID getId();
        String getSymbol();
        String getCompanyName();
        String getStatus();
        Long getTotalShares();
        java.math.BigDecimal getCurrentPrice();
    }

    @Query(nativeQuery = true, value = """
            select s.id, s.symbol, s.company_name as "companyName", s.status,
                   s.total_shares as "totalShares",
                   (select t.price from trades t where t.stock_id = s.id
                    order by t.trade_time desc, t.id desc limit 1) as "currentPrice"
            from stocks s where upper(s.status) = 'ACTIVE' order by s.symbol
            """)
    List<Quote> activeQuotes();

    List<Stock> findByStatusIgnoreCaseOrderBySymbolAsc(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Stock s where s.id = :id")
    Optional<Stock> findForUpdate(@Param("id") UUID id);

}
