-- Existing transaction rows have no funding receipt. Hibernate creates these
-- columns and constraints when it builds the table on a fresh install.
DO $$
BEGIN
    IF to_regclass('wallet_transactions') IS NULL THEN
        RETURN;
    END IF;

    ALTER TABLE wallet_transactions
        ADD COLUMN idempotency_key uuid,
        ADD COLUMN balance_after numeric(19,4),
        ADD CONSTRAINT uk_wallet_transaction_idempotency UNIQUE (wallet_id, idempotency_key),
        ADD CONSTRAINT wallet_funding_receipt_check CHECK (
            (idempotency_key IS NULL AND balance_after IS NULL)
            OR (idempotency_key IS NOT NULL AND balance_after IS NOT NULL AND type = 'DEPOSIT'
                AND amount > 0 AND amount = round(amount, 2) AND balance_after >= 0)
        );
END
$$;
