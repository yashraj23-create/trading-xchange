package com.example.demo.dto;

import com.example.demo.entity.OrderSide;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PortfolioDashboardResponse(BigDecimal availableBalance, BigDecimal reservedCash, BigDecimal portfolioValue,
                                         BigDecimal investedAmount, BigDecimal holdingsValue,
                                         BigDecimal totalPnl, BigDecimal totalPnlPercent, BigDecimal todaysPnl,
                                         List<Holding> holdings, List<Execution> recentTrades) {
    public record Holding(String symbol, String company, long quantity, BigDecimal avgBuyPrice,
                          BigDecimal ltp, BigDecimal investedValue, BigDecimal currentValue,
                          BigDecimal pnl, BigDecimal pnlPercent, BigDecimal todayPnl) {}

    public record Execution(UUID id, OrderSide side, String symbol, long quantity,
                            BigDecimal price, BigDecimal total, Instant time) {}
}
