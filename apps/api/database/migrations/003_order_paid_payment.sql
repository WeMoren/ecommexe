-- Track the payment attempt that successfully settled each order.

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS paid_payment_id BIGINT
    REFERENCES payments(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_orders_paid_payment_id
    ON orders(paid_payment_id);