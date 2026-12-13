package com.example.demo.controller;

import com.example.demo.dto.DepositRequest;
import com.example.demo.dto.Withdraw;
import com.example.demo.security.UserPrinciple;
import com.example.demo.service.WalletService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
public class WalletController {
    private final WalletService walletService;

    @GetMapping("/balance")
    public ResponseEntity<BigDecimal> getBalance(@AuthenticationPrincipal UserPrinciple principal) {
        return ResponseEntity.of(walletService.getBalance(principal.GetUser()));
    }

    @PostMapping("/deposit")
    public ResponseEntity<BigDecimal> deposit(@Valid @RequestBody DepositRequest request,
                                               @RequestHeader("Idempotency-Key") UUID key,
                                               @AuthenticationPrincipal UserPrinciple principal) {
        return ResponseEntity.ok(walletService.deposit(request.getAmount(), key, principal.GetUser()));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<BigDecimal> withdraw(@RequestBody Withdraw request,
                                                @AuthenticationPrincipal UserPrinciple principal) {
        return ResponseEntity.ok(walletService.Withdraw(principal.GetUser(), request.getWithdraw()));
    }
}
