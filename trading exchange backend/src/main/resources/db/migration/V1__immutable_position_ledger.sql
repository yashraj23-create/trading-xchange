CREATE TABLE position_ledger (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    stock_id uuid NOT NULL,
    entry_type text NOT NULL,
    reference_type text GENERATED ALWAYS AS (
        CASE entry_type
            WHEN 'OPENING' THEN 'POSITION'
            WHEN 'SELL_RESERVED' THEN 'ORDER'
            WHEN 'SELL_RELEASED' THEN 'ORDER'
            WHEN 'BUY_FILL' THEN 'TRADE'
            WHEN 'SELL_FILL' THEN 'TRADE'
            WHEN 'CORRECTION' THEN 'LEDGER_ENTRY'
        END
    ) STORED NOT NULL,
    reference_id uuid NOT NULL,
    owned_delta bigint NOT NULL,
    reserved_delta bigint NOT NULL,
    entry_time timestamptz NOT NULL DEFAULT clock_timestamp(),
    reason text,
    UNIQUE (entry_type, reference_id),
    CHECK (
        CASE entry_type
            WHEN 'OPENING' THEN owned_delta > 0 AND reserved_delta = 0
            WHEN 'BUY_FILL' THEN owned_delta > 0 AND reserved_delta = 0
            WHEN 'SELL_FILL' THEN owned_delta < 0 AND reserved_delta = owned_delta
            WHEN 'SELL_RESERVED' THEN owned_delta = 0 AND reserved_delta > 0
            WHEN 'SELL_RELEASED' THEN owned_delta = 0 AND reserved_delta < 0
            WHEN 'CORRECTION' THEN (owned_delta <> 0 OR reserved_delta <> 0)
                AND reason IS NOT NULL AND btrim(reason) <> ''
            ELSE false
        END
    )
);

CREATE INDEX position_ledger_account_stock_idx ON position_ledger (user_id, stock_id);

-- On a fresh install Hibernate creates the trading tables after Flyway.
-- On an upgrade, snapshot the current projections without inventing historical fills.
DO $$
BEGIN
    IF to_regclass('portfolios') IS NULL AND to_regclass('orders') IS NULL THEN
        RETURN;
    END IF;
    IF to_regclass('portfolios') IS NULL OR to_regclass('orders') IS NULL OR to_regclass('stocks') IS NULL THEN
        RAISE EXCEPTION 'Cannot initialize position ledger from an incomplete trading schema';
    END IF;

    LOCK TABLE stocks, orders, portfolios IN SHARE ROW EXCLUSIVE MODE;

    IF EXISTS (SELECT FROM portfolios WHERE quantity < 0) OR EXISTS (
        SELECT FROM orders o
        LEFT JOIN portfolios p ON (p.user_id, p.stock_id) = (o.user_id, o.stock_id)
        WHERE o.side = 'SELL' AND o.status IN ('OPEN', 'PARTIALLY_FILLED')
        GROUP BY o.user_id, o.stock_id, p.quantity
        HAVING min(o.remaining_qty) <= 0 OR sum(o.remaining_qty) > coalesce(p.quantity, 0)
    ) THEN
        RAISE EXCEPTION 'Resolve inconsistent owned or reserved shares before enabling the position ledger';
    END IF;

    INSERT INTO position_ledger (user_id, stock_id, entry_type, reference_id, owned_delta, reserved_delta)
    SELECT user_id, stock_id, 'OPENING', id, quantity, 0 FROM portfolios WHERE quantity > 0;

    INSERT INTO position_ledger (user_id, stock_id, entry_type, reference_id, owned_delta, reserved_delta)
    SELECT user_id, stock_id, 'SELL_RESERVED', id, 0, remaining_qty
    FROM orders WHERE side = 'SELL' AND status IN ('OPEN', 'PARTIALLY_FILLED');
END
$$;

CREATE FUNCTION enforce_position_ledger_insert() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    owned numeric;
    reserved numeric;
BEGIN
    -- Serialize with order admission, settlement and cancellation, including across processes.
    PERFORM 1 FROM stocks WHERE id = NEW.stock_id FOR UPDATE;
    IF NOT FOUND OR NOT EXISTS (SELECT FROM users WHERE id = NEW.user_id) THEN
        RAISE EXCEPTION 'Position posting requires an existing instrument and account' USING ERRCODE = '23503';
    END IF;

    IF NEW.entry_type = 'CORRECTION' AND NOT EXISTS (
        SELECT FROM position_ledger original
        WHERE original.id = NEW.reference_id
          AND original.user_id = NEW.user_id AND original.stock_id = NEW.stock_id
          AND original.owned_delta::numeric + NEW.owned_delta = 0
          AND original.reserved_delta::numeric + NEW.reserved_delta = 0
    ) THEN
        RAISE EXCEPTION 'A position correction must compensate a posting for the same account and instrument'
            USING ERRCODE = '23514';
    END IF;

    SELECT coalesce(sum(owned_delta), 0) + NEW.owned_delta,
           coalesce(sum(reserved_delta), 0) + NEW.reserved_delta
    INTO owned, reserved
    FROM position_ledger WHERE user_id = NEW.user_id AND stock_id = NEW.stock_id;

    IF owned < 0 OR owned > 9223372036854775807 OR reserved < 0 OR reserved > owned THEN
        RAISE EXCEPTION 'Position posting would violate 0 <= reserved <= owned' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END
$$;

CREATE TRIGGER position_ledger_validate_insert
BEFORE INSERT ON position_ledger FOR EACH ROW EXECUTE FUNCTION enforce_position_ledger_insert();

CREATE FUNCTION reject_position_ledger_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Position ledger is append-only' USING ERRCODE = '55000';
END
$$;

CREATE TRIGGER position_ledger_immutable
BEFORE UPDATE OR DELETE OR TRUNCATE ON position_ledger
FOR EACH STATEMENT EXECUTE FUNCTION reject_position_ledger_mutation();
