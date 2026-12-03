package com.example.demo.controller;

import com.example.demo.dto.PortfolioDashboardResponse;
import com.example.demo.security.UserPrinciple;
import com.example.demo.service.PortfolioService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/portfolio")
@RequiredArgsConstructor
public class PortfolioController {
    private final PortfolioService portfolioService;

    @GetMapping
    public PortfolioDashboardResponse dashboard(@AuthenticationPrincipal UserPrinciple principal) {
        return portfolioService.getDashboard(principal.GetUser());
    }
}
