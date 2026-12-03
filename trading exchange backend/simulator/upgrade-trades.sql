BEGIN;

ALTER TABLE trades
    ALTER COLUMN buy_order_id DROP NOT NULL,
    ALTER COLUMN sell_order_id DROP NOT NULL,
    ALTER COLUMN buyer_id DROP NOT NULL,
    ALTER COLUMN seller_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS trades_stock_time_idx ON trades (stock_id, trade_time, id);

COMMIT;
