package com.example.demo.controller;

import com.example.demo.service.TradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/trade")
@RequiredArgsConstructor
public class TradeController {
    private final TradeService tradeService;

    @GetMapping("/{stockId}")
    public List<TradeService.Execution> trades(@PathVariable UUID stockId) {
        return tradeService.trades(stockId);
    }

    @GetMapping("/{stockId}/candles")
    public List<TradeService.Candle> candles(@PathVariable UUID stockId,
                                            @RequestParam(defaultValue = "1") int intervalMinutes,
                                            @RequestParam(defaultValue = "120") int limit) {
        return tradeService.candles(stockId, intervalMinutes, limit);
    }
}
