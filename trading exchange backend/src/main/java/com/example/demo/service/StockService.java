package com.example.demo.service;

import com.example.demo.Mapper.StockMapper;
import com.example.demo.Repository.StockRepo;
import com.example.demo.dto.StockResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StockService {

    private final StockRepo stockRepo;
    private final StockMapper stockMapper;

    public List<StockRepo.Quote> getActiveQuotes() {
        return stockRepo.activeQuotes();
    }

    public List<StockResponse> getActiveStocks() {
        return stockRepo.findByStatusIgnoreCaseOrderBySymbolAsc("ACTIVE").stream()
                .map(stockMapper::toResponse)
                .toList();
    }

    public List<StockResponse> getAllStocks() {
        return stockRepo.findAll(Sort.by("symbol")).stream()
                .map(stockMapper::toResponse)
                .toList();
    }
}
