package com.example.demo.controller;


import com.example.demo.dto.DepositRequest;
import com.example.demo.dto.Withdraw;
import com.example.demo.security.UserPrinciple;
import com.example.demo.service.WalletService;
import org.flywaydb.core.internal.util.JsonUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Objects;

@RestController
@RequestMapping("/wallet")
public class WalletController {

    @Autowired
    private WalletService walletService;

    @GetMapping("/balance")
    public ResponseEntity<BigDecimal> getBalance(@AuthenticationPrincipal UserPrinciple userPrinciple) {

        System.out.println(
                "balance method is called"
        );
        return ResponseEntity.of(walletService.getBalance(userPrinciple.GetUser()));
    }

    @PostMapping("/deposit")
    public ResponseEntity<BigDecimal> deposit(
            @RequestBody DepositRequest request) {


        System.out.println("deposit is called");

        UserPrinciple userPrinciple = (UserPrinciple) Objects.
                requireNonNull(SecurityContextHolder.getContext().
                getAuthentication()).getPrincipal();

        assert userPrinciple != null;
        BigDecimal balance = walletService.deposit(request.getAmount(), userPrinciple.GetUser());
        return ResponseEntity.ok(balance);
    }

    @PostMapping("/withdraw")
    public ResponseEntity<?> withdraw(@RequestBody Withdraw withdraw){

        System.out.println("withdraw api is called");

        UserPrinciple userPrinciple = (UserPrinciple) Objects.
                requireNonNull(SecurityContextHolder.getContext().
                        getAuthentication()).getPrincipal();

        assert userPrinciple != null;
        BigDecimal amount = walletService.Withdraw(userPrinciple.GetUser(), withdraw.getWithdraw());

        return ResponseEntity.ok(amount);
    }

}
