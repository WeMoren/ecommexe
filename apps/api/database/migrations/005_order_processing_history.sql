-- Track administrative order status transitions for auditability.

CREATE TABLE IF NOT EXISTS order_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
    previous_status VARCHAR(30) NOT NULL,
    new_status VARCHAR(30) NOT NULL,
    changed_by BIGINT NOT NULL REFERENCES admin_users(id) ON DELETE RESTRICT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Retrieve an order's status history chronologically.
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_created
    ON order_status_history (order_id, created_at DESC, id DESC);

-- Support audit queries by admin.
CREATE INDEX IF NOT EXISTS idx_order_status_history_changed_by
    ON order_status_history (changed_by);