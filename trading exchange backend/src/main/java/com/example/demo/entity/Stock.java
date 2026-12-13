package com.example.demo.entity;


import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Check;
import org.hibernate.annotations.ColumnDefault;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "stocks")
@Check(name = "stocks_admission_rules_check", constraints = """
        status IN ('ACTIVE', 'HALTED', 'INACTIVE') AND tick_size > 0
        AND lot_size > 0 AND max_order_quantity >= lot_size AND max_order_notional > 0
        """)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Stock {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String symbol;

    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Column(name = "current_price", precision = 19, scale = 4)
    private BigDecimal currentPrice;

    @Column(name = "total_shares", nullable = false)
    private Long totalShares;

    public enum TradingStatus { ACTIVE, HALTED, INACTIVE }

    @Builder.Default
    @Column(nullable = false)
    @ColumnDefault("'INACTIVE'")
    private String status = TradingStatus.INACTIVE.name();

    @Builder.Default
    @Column(nullable = false, precision = 19, scale = 4)
    @ColumnDefault("0.0001")
    private BigDecimal tickSize = new BigDecimal("0.0001");

    @Builder.Default
    @Column(nullable = false)
    @ColumnDefault("1")
    private long lotSize = 1;

    @Builder.Default
    @Column(nullable = false)
    @ColumnDefault("1000000")
    private long maxOrderQuantity = 1_000_000;

    @Builder.Default
    @Column(nullable = false, precision = 19, scale = 4)
    @ColumnDefault("999999999999999.9999")
    private BigDecimal maxOrderNotional = new BigDecimal("999999999999999.9999");

    private String exchange;

    private String sector;

    private BigDecimal previousClose;

    private BigDecimal marketCap;

    private BigDecimal dayHigh;

    private BigDecimal dayLow;
}
