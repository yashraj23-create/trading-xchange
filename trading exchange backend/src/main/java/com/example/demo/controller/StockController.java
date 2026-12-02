package com.example.demo.controller;

import com.example.demo.dto.StockResponse;
import com.example.demo.service.StockService;
import com.fasterxml.jackson.annotation.JsonView;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class StockController {

    private final StockService stockService;

    @GetMapping("/api/stocks")
    @JsonView(StockResponse.Listing.class)
    public List<StockResponse> getActiveStocks() {
        return stockService.getActiveStocks();
    }

    @GetMapping("/stocks/getStocks")
    public List<StockResponse> getAllStocks() {
        return stockService.getAllStocks();
    }
}
