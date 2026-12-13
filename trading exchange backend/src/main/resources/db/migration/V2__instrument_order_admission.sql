-- Fresh schemas get these columns and the check constraint from the Stock mapping.
DO $$
BEGIN
    IF to_regclass('stocks') IS NULL THEN
        RETURN;
    END IF;

    ALTER TABLE stocks
        ADD COLUMN tick_size numeric(19,4) NOT NULL DEFAULT 0.0001,
        ADD COLUMN lot_size bigint NOT NULL DEFAULT 1,
        ADD COLUMN max_order_quantity bigint NOT NULL DEFAULT 1000000,
        ADD COLUMN max_order_notional numeric(19,4) NOT NULL DEFAULT 999999999999999.9999;

    UPDATE stocks
    SET status = CASE upper(btrim(status))
        WHEN 'ACTIVE' THEN 'ACTIVE'
        WHEN 'HALTED' THEN 'HALTED'
        ELSE 'INACTIVE'
    END
    WHERE status IS NULL OR status NOT IN ('ACTIVE', 'HALTED', 'INACTIVE');

    ALTER TABLE stocks
        ALTER COLUMN status SET DEFAULT 'INACTIVE',
        ALTER COLUMN status SET NOT NULL,
        ADD CONSTRAINT stocks_admission_rules_check CHECK (
            status IN ('ACTIVE', 'HALTED', 'INACTIVE') AND tick_size > 0
            AND lot_size > 0 AND max_order_quantity >= lot_size AND max_order_notional > 0
        );
END
$$;
