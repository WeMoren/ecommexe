-- Inventory reservation lifecycle for EcommerceExe.
-- Physical stock is deducted only when payment succeeds.

CREATE TABLE inventory_reservations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'reserved'
        CHECK (status IN ('reserved', 'consumed', 'released')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT inventory_reservation_expiry_check
        CHECK (expires_at > created_at)
);

CREATE INDEX idx_inventory_reservations_order
    ON inventory_reservations(order_id);

CREATE INDEX idx_inventory_reservations_product_status
    ON inventory_reservations(product_id, status);

CREATE INDEX idx_inventory_reservations_expiry
    ON inventory_reservations(expires_at)
    WHERE status = 'reserved';

CREATE UNIQUE INDEX idx_inventory_reservations_active_unique
    ON inventory_reservations(order_id, product_id)
    WHERE status = 'reserved';

ALTER TABLE products
    ADD CONSTRAINT products_stock_quantity_nonnegative
        CHECK (stock_quantity >= 0),
    ADD CONSTRAINT products_low_stock_threshold_nonnegative
        CHECK (low_stock_threshold >= 0);
