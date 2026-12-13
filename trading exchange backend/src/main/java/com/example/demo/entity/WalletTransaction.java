package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Check;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "wallet_transactions", uniqueConstraints =
        @UniqueConstraint(name = "uk_wallet_transaction_idempotency", columnNames = {"wallet_id", "idempotency_key"}))
@Check(name = "wallet_funding_receipt_check", constraints = """
        (idempotency_key IS NULL AND balance_after IS NULL)
        OR (idempotency_key IS NOT NULL AND balance_after IS NOT NULL AND type = 'DEPOSIT'
            AND amount > 0 AND amount = round(amount, 2) AND balance_after >= 0)
        """)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WalletTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "wallet_id", nullable = false)
    private Wallet wallet;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WalletTransactionType type;

    @Column(nullable = false, precision = 19, scale = 4)
    private BigDecimal amount;

    @Column(name = "idempotency_key", updatable = false)
    private UUID idempotencyKey;

    @Column(name = "balance_after", precision = 19, scale = 4, updatable = false)
    private BigDecimal balanceAfter;

    @Column(name = "reference_id")
    private UUID referenceId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}