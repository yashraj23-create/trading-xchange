package com.example.demo.Mapper;

import com.example.demo.dto.PortfolioStockResponse;
import com.example.demo.entity.Portfolio;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PortfolioMapper {

    private final StockMapper stockMapper = new StockMapper();

    public PortfolioStockResponse toResponse(Portfolio portfolio) {
        if (portfolio == null) {
            return null;
        }

        PortfolioStockResponse response = new PortfolioStockResponse();
        response.setUserId(portfolio.getUser().getId());
        response.setStock(List.of(stockMapper.toResponse(portfolio.getStock())));
        response.setQuantity(portfolio.getQuantity());
        response.setAverageBuyPrice(portfolio.getAverageBuyPrice());
        response.setInvestedValue(portfolio.getInvestedValue());
        response.setCurrentValue(portfolio.getCurrentValue());
        response.setTotalPnl(portfolio.getTotalPnl());
        response.setTotalPnlPercentage(portfolio.getTotalPnlPercentage());
        return response;
    }
}