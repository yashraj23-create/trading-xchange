package com.example.demo.service;

import com.example.demo.Mapper.WalletMapper;
import com.example.demo.Repository.WalletRepo;
import com.example.demo.dto.WalletResponse;
import com.example.demo.entity.User;
import com.example.demo.entity.Wallet;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;

@Service
public class WalletService {
    @Autowired
    private WalletMapper walletMapper;

    @Autowired
    private WalletRepo walletRepo;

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
    public BigDecimal deposit(BigDecimal amount, User user){
        requirePositiveAmount(amount);
        Wallet wallet = walletRepo.findForUpdate(user.getId())
                .orElseThrow(() -> new RuntimeException("user not found"));

        wallet.setBalance(wallet.getBalance().add(amount));

        return walletRepo.save(wallet).getBalance();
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
