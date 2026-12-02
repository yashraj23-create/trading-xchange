package com.example.demo.dto;

import com.fasterxml.jackson.annotation.JsonView;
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
    public interface Listing {}
    public interface Details extends Listing {}


    @JsonView(Listing.class)
    private UUID id;

    @JsonView(Listing.class)
    private String symbol;

    @JsonView(Listing.class)
    private String companyName;

    @JsonView(Listing.class)
    private BigDecimal currentPrice;

    @JsonView(Listing.class)
    private Long totalShares;

    @JsonView(Listing.class)
    private String status;

    @JsonView(Details.class)
    private String exchange;

    @JsonView(Details.class)
    private String sector;

    @JsonView(Details.class)
    private BigDecimal previousClose;

    @JsonView(Details.class)
    private BigDecimal marketCap;

    @JsonView(Details.class)
    private BigDecimal dayHigh;

    @JsonView(Details.class)
    private BigDecimal dayLow;

}
