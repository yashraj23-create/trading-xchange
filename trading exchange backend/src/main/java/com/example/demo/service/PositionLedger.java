package com.example.demo.service;

import com.example.demo.entity.Order;
import com.example.demo.entity.Trade;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PositionLedger {
    private final JdbcTemplate jdbc;

    public record Balance(long owned, long reserved) {
        public long available() { return owned - reserved; }
    }

    public record Reconciliation(UUID stockId, String symbol, long ledgerOwned, long ledgerReserved,
                                 long ledgerAvailable, long portfolioOwned, long orderReserved,
                                 boolean consistent) {}

    @Transactional(propagation = Propagation.MANDATORY)
    public Balance balance(UUID userId, UUID stockId) {
        return jdbc.queryForObject("""
                SELECT coalesce(sum(owned_delta), 0) AS owned, coalesce(sum(reserved_delta), 0) AS reserved
                FROM position_ledger WHERE user_id = ? AND stock_id = ?
                """, (row, index) -> new Balance(row.getLong("owned"), row.getLong("reserved")), userId, stockId);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void reserve(Order sell) {
        append("SELL_RESERVED", sell.getUser().getId(), sell.getStock().getId(), sell.getId(), 0, sell.getQuantity());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void release(Order sell) {
        append("SELL_RELEASED", sell.getUser().getId(), sell.getStock().getId(), sell.getId(), 0, -sell.getRemainingQty());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void settle(Trade trade) {
        UUID stockId = trade.getStock().getId();
        long quantity = trade.getQuantity();
        if (trade.getBuyer() != null) {
            append("BUY_FILL", trade.getBuyer().getId(), stockId, trade.getId(), quantity, 0);
        }
        if (trade.getSeller() != null) {
            append("SELL_FILL", trade.getSeller().getId(), stockId, trade.getId(), -quantity, -quantity);
        }
    }

    private void append(String type, UUID userId, UUID stockId, UUID referenceId, long owned, long reserved) {
        jdbc.update("""
                INSERT INTO position_ledger (entry_type, user_id, stock_id, reference_id, owned_delta, reserved_delta)
                VALUES (?, ?, ?, ?, ?, ?)
                """, type, userId, stockId, referenceId, owned, reserved);
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public List<Reconciliation> reconcile(UUID userId) {
        return jdbc.query("""
                WITH ledger AS (
                    SELECT stock_id, sum(owned_delta) AS owned, sum(reserved_delta) AS reserved
                    FROM position_ledger WHERE user_id = ? GROUP BY stock_id
                ), holdings AS (
                    SELECT stock_id, quantity FROM portfolios WHERE user_id = ?
                ), holds AS (
                    SELECT o.stock_id, sum(o.remaining_qty) AS reserved
                    FROM orders o WHERE o.user_id = ? AND o.side = 'SELL' AND o.status IN ('OPEN', 'PARTIALLY_FILLED')
                    GROUP BY o.stock_id
                ), instruments AS (
                    SELECT stock_id FROM ledger UNION SELECT stock_id FROM holdings UNION SELECT stock_id FROM holds
                )
                SELECT i.stock_id, s.symbol, coalesce(l.owned, 0) AS ledger_owned,
                       coalesce(l.reserved, 0) AS ledger_reserved, coalesce(h.quantity, 0) AS portfolio_owned,
                       coalesce(o.reserved, 0) AS order_reserved
                FROM instruments i
                LEFT JOIN stocks s ON s.id = i.stock_id
                LEFT JOIN ledger l ON l.stock_id = i.stock_id
                LEFT JOIN holdings h ON h.stock_id = i.stock_id
                LEFT JOIN holds o ON o.stock_id = i.stock_id
                ORDER BY s.symbol, i.stock_id
                """, (row, index) -> {
            long owned = row.getLong("ledger_owned");
            long reserved = row.getLong("ledger_reserved");
            long portfolioOwned = row.getLong("portfolio_owned");
            long orderReserved = row.getLong("order_reserved");
            return new Reconciliation(row.getObject("stock_id", UUID.class), row.getString("symbol"),
                    owned, reserved, owned - reserved, portfolioOwned, orderReserved,
                    owned == portfolioOwned && reserved == orderReserved && reserved >= 0 && reserved <= owned);
        }, userId, userId, userId);
    }
}
