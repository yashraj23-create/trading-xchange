package com.example.demo.service;

import com.example.demo.Repository.WalletRepo;
import com.example.demo.Repository.WalletTransactionRepo;
import com.example.demo.entity.WalletTransaction;
import com.example.demo.entity.WalletTransactionType;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class WalletService {
    @Autowired
    private WalletRepo walletRepo;

    @Autowired
    private WalletTransactionRepo walletTransactions;

    @Autowired
    private OrderService orderService;

    @Value("${exchange.wallet.funding.minimum:0.01}")
    private BigDecimal minimumFunding;

    @Value("${exchange.wallet.funding.maximum:100000}")
    private BigDecimal maximumFunding;

    @Value("${exchange.wallet.funding.balance-cap:${EXCHANGE_WALLET_FUNDING_BALANCE_CAP:1000000}}")
    private BigDecimal maximumBalance;

    @PostConstruct
    void validateFundingLimits() {
        var limits = java.util.List.of(minimumFunding, maximumFunding, maximumBalance);
        if (limits.stream().anyMatch(limit -> limit.signum() <= 0 || limit.stripTrailingZeros().scale() > 2)
                || minimumFunding.compareTo(maximumFunding) > 0 || maximumFunding.compareTo(maximumBalance) > 0
                || maximumBalance.compareTo(new BigDecimal("999999999999999.99")) > 0) {
            throw new IllegalStateException("Invalid wallet funding limits: require 0 < minimum <= maximum <= balance cap, in INR cents");
        }
    }

    public Optional<BigDecimal> getBalance(User user) {
        return walletRepo.findByUserId(user.getId()).map(Wallet::getBalance);
    }

    public void createWallet(User user){
       Wallet wallet = new Wallet();
        wallet.setBalance(BigDecimal.valueOf(0));
        wallet.setUser(user);
        walletRepo.save(wallet);
    }
    @Transactional
    public BigDecimal deposit(BigDecimal amount, UUID key, User user) {
        if (key == null || amount == null || amount.signum() <= 0 || amount.scale() > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provide an idempotency key and a positive INR amount with at most two decimal places");
        }

        // All wallet mutations use this row lock, so retries see the committed receipt.
        Wallet wallet = walletRepo.findForUpdate(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Wallet not found"));
        var receipt = walletTransactions.findByWalletIdAndIdempotencyKey(wallet.getId(), key);
        if (receipt.isPresent()) {
            WalletTransaction original = receipt.get();
            if (original.getType() != WalletTransactionType.DEPOSIT || original.getAmount().compareTo(amount) != 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Idempotency key already used for another funding request");
            }
            return original.getBalanceAfter();
        }

        if (amount.compareTo(minimumFunding) < 0 || amount.compareTo(maximumFunding) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Deposit must be between INR " + minimumFunding.toPlainString()
                            + " and INR " + maximumFunding.toPlainString());
        }
        BigDecimal balance = wallet.getBalance().add(amount.setScale(2));
        if (balance.add(orderService.reservedCash(user)).compareTo(maximumBalance) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Deposit would exceed the INR " + maximumBalance.toPlainString() + " wallet balance cap");
        }

        wallet.setBalance(balance);
        walletTransactions.save(WalletTransaction.builder().wallet(wallet).type(WalletTransactionType.DEPOSIT)
                .idempotencyKey(key).amount(amount.setScale(2)).balanceAfter(balance).createdAt(Instant.now()).build());
        return balance;
    }

    @Transactional
    public BigDecimal Withdraw(User user, BigDecimal withdraw){
        requirePositiveAmount(withdraw);
        BigDecimal amount;
        Wallet wallet = walletRepo.findForUpdate(user.getId())
                .orElseThrow(() -> new RuntimeException("user not found"));


        if (wallet.getBalance()
                .compareTo(withdraw) >= 0) {

            wallet.setBalance(wallet.getBalance().subtract(withdraw));

            walletRepo.save(wallet);

            amount = wallet.getBalance();
        }else throw new RuntimeException("not sufficient balance");

        return amount;
    }

    private void requirePositiveAmount(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Wallet amount must be positive");
        }
    }

}
