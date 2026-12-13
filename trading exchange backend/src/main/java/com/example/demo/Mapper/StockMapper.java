package com.example.demo.Mapper;


import com.example.demo.dto.StockResponse;
import com.example.demo.entity.Stock;

import org.springframework.stereotype.Component;

@Component
public class StockMapper {

    public StockResponse toResponse(Stock stock) {
        return StockResponse.builder()
                .id(stock.getId())
                .symbol(stock.getSymbol())
                .companyName(stock.getCompanyName())
                .currentPrice(stock.getCurrentPrice())
                .totalShares(stock.getTotalShares())
                .status(stock.getStatus())
                .exchange(stock.getExchange())
                .sector(stock.getSector())
                .previousClose(stock.getPreviousClose())
                .marketCap(stock.getMarketCap())
                .dayHigh(stock.getDayHigh())
                .dayLow(stock.getDayLow())
                .build();
    }

    public Stock toEntity(StockResponse dto) {
        return Stock.builder()
                .id(dto.getId())
                .symbol(dto.getSymbol())
                .companyName(dto.getCompanyName())
                .currentPrice(dto.getCurrentPrice())
                .totalShares(dto.getTotalShares())
                .status(dto.getStatus() == null ? Stock.TradingStatus.INACTIVE.name() : dto.getStatus())
                .exchange(dto.getExchange())
                .sector(dto.getSector())
                .previousClose(dto.getPreviousClose())
                .marketCap(dto.getMarketCap())
                .dayHigh(dto.getDayHigh())
                .dayLow(dto.getDayLow())
                .build();
    }
}
