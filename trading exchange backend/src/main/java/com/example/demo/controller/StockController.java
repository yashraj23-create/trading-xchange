package com.example.demo.controller;

import com.example.demo.dto.StockResponse;
import com.example.demo.entity.Stock;
import com.example.demo.service.OrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import com.example.demo.service.StockService;
import com.fasterxml.jackson.annotation.JsonView;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.service.TradeService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class StockController {

    private final StockService stockService;
    private final TradeService tradeService;
    private final OrderService orderService;

    public record TradingStatusRequest(@NotNull Stock.TradingStatus status) {}

    @PatchMapping("/api/admin/stocks/{stockId}/status")
    public OrderService.StatusChange changeStatus(@PathVariable UUID stockId,
                                                  @Valid @RequestBody TradingStatusRequest request) {
        return orderService.changeTradingStatus(stockId, request.status());
    }

    @GetMapping("/api/stocks/quotes")
    public List<com.example.demo.Repository.StockRepo.Quote> quotes() {
        return stockService.getActiveQuotes();
    }

    @GetMapping("/api/stocks/{stockId}/candles")
    public List<TradeService.CandleResponse> candles(@PathVariable UUID stockId,
                                                      @RequestParam String interval,
                                                      @RequestParam Instant from,
                                                      @RequestParam Instant to) {
        return tradeService.history(stockId, interval, from, to);
    }

    @GetMapping("/api/stocks/{stockId}/order-book")
    public OrderService.MarketDepth orderBook(@PathVariable UUID stockId,
                                               @RequestParam(defaultValue = "20") int depth) {
        return orderService.marketDepth(stockId, depth);
    }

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
