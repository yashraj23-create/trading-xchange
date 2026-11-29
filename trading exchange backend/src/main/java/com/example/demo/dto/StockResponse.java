package com.example.demo.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
//import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockResponse {


    private UUID id;

    private String symbol;

    private String companyName;

    private BigDecimal currentPrice;

    private Long totalShares;

    private String status;

    private String exchange;

    private String sector;

    private BigDecimal previousClose;

    private BigDecimal marketCap;

    private BigDecimal dayHigh;

    private BigDecimal dayLow;

}