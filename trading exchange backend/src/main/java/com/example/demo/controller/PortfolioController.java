package com.example.demo.controller;

import com.example.demo.dto.PortfolioDashboardResponse;
import com.example.demo.security.UserPrinciple;
import com.example.demo.service.PortfolioService;
import com.example.demo.service.PositionLedger;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/portfolio")
@RequiredArgsConstructor
public class PortfolioController {
    private final PortfolioService portfolioService;
    private final PositionLedger positionLedger;

    @GetMapping
    public PortfolioDashboardResponse dashboard(@AuthenticationPrincipal UserPrinciple principal) {
        return portfolioService.getDashboard(principal.GetUser());
    }

    @GetMapping("/positions/reconciliation")
    public List<PositionLedger.Reconciliation> reconcile(@AuthenticationPrincipal UserPrinciple principal) {
        return positionLedger.reconcile(principal.GetUser().getId());
    }
}
