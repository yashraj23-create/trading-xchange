package com.example.demo.service;

import com.example.demo.Repository.PortfolioRepo;
import com.example.demo.Repository.TradeRepo;
import com.example.demo.dto.PortfolioDashboardResponse;
import com.example.demo.dto.PortfolioDashboardResponse.Holding;
import com.example.demo.entity.OrderSide;
import com.example.demo.entity.Portfolio;
import com.example.demo.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class PortfolioService {
    private final WalletService walletService;
    private final OrderService orderService;
    private final PortfolioRepo portfolioRepo;
    private final TradeRepo tradeRepo;

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PortfolioDashboardResponse getDashboard(User user) {
        BigDecimal balance = walletService.getBalance(user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Wallet not found"));
        var userId = user.getId();
        var holdings = portfolioRepo.findByUserIdAndQuantityGreaterThan(userId, 0L).stream()
                .map(this::toHolding)
                .sorted(Comparator.comparing(Holding::currentValue,
                        Comparator.nullsLast(Comparator.reverseOrder())).thenComparing(Holding::symbol))
                .toList();
        BigDecimal holdingsValue = sumKnown(holdings, Holding::currentValue);
        BigDecimal investedAmount = sumKnown(holdings, Holding::investedValue);
        BigDecimal totalPnl = sumKnown(holdings, Holding::pnl);
        var recentTrades = tradeRepo.findTop20ByBuyerOrSellerOrderByTradeTimeDescIdDesc(user, user)
                .stream()
                .map(trade -> new PortfolioDashboardResponse.Execution(
                        trade.getId(), trade.getBuyer() != null && trade.getBuyer().getId().equals(userId)
                                ? OrderSide.BUY : OrderSide.SELL,
                        trade.getStock().getSymbol(), trade.getQuantity(), trade.getPrice(),
                        trade.getPrice().multiply(BigDecimal.valueOf(trade.getQuantity())), trade.getTradeTime()))
                .toList();
        BigDecimal reservedCash = orderService.reservedCash(user);
        BigDecimal portfolioValue = holdingsValue == null ? null : balance.add(reservedCash).add(holdingsValue);
        return new PortfolioDashboardResponse(balance, reservedCash, portfolioValue, investedAmount, holdingsValue,
                totalPnl, percentage(totalPnl, investedAmount), sumKnown(holdings, Holding::todayPnl),
                holdings, recentTrades);
    }

    private Holding toHolding(Portfolio portfolio) {
        var stock = portfolio.getStock();
        long quantity = portfolio.getQuantity();
        BigDecimal shares = BigDecimal.valueOf(quantity);
        BigDecimal averageBuyPrice = portfolio.getAverageBuyPrice();
        BigDecimal investedValue = averageBuyPrice == null ? null : averageBuyPrice.multiply(shares);
        BigDecimal price = stock.getCurrentPrice();
        BigDecimal currentValue = price == null ? null : price.multiply(shares);
        BigDecimal pnl = investedValue == null || currentValue == null ? null : currentValue.subtract(investedValue);
        BigDecimal previousClose = stock.getPreviousClose();
        BigDecimal todayPnl = price == null || previousClose == null ? null
                : price.subtract(previousClose).multiply(shares);
        return new Holding(stock.getSymbol(), stock.getCompanyName(), quantity, averageBuyPrice,
                price, investedValue, currentValue, pnl, percentage(pnl, investedValue), todayPnl);
    }

    private static BigDecimal sumKnown(Iterable<Holding> holdings, Function<Holding, BigDecimal> metric) {
        BigDecimal sum = BigDecimal.ZERO;
        for (Holding holding : holdings) {
            BigDecimal value = metric.apply(holding);
            if (value == null) {
                return null;
            }
            sum = sum.add(value);
        }
        return sum;
    }

    private static BigDecimal percentage(BigDecimal pnl, BigDecimal investedAmount) {
        if (pnl == null || investedAmount == null) {
            return null;
        }
        return investedAmount.signum() == 0 ? BigDecimal.ZERO
                : pnl.movePointRight(2).divide(investedAmount, 4, RoundingMode.HALF_UP);
    }
}
