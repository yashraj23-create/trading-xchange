package com.example.demo.controller;

import com.example.demo.dto.StockResponse;
import com.example.demo.service.StockService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/stocks")
@RequiredArgsConstructor
public class StockController {

    private final StockService stockService;

    @GetMapping("/getStocks")
    public List<StockResponse> getAllStocks() {
        return stockService.getAllStocks();
    }
}
