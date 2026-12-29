-- Store individual full and partial refund requests.
CREATE TABLE IF NOT EXISTS refunds (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    payment_id BIGINT NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,

    amount NUMERIC(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'NGN',

    reference VARCHAR(100) NOT NULL UNIQUE,
    provider_refund_id VARCHAR(100),

    idempotency_key VARCHAR(100) NOT NULL UNIQUE,

    status VARCHAR(30) NOT NULL DEFAULT 'pending',

    reason TEXT NOT NULL,
    requested_by BIGINT NOT NULL REFERENCES admin_users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,

    CONSTRAINT refunds_amount_check CHECK (amount > 0),

    CONSTRAINT refunds_status_check CHECK (
        status IN (
            'pending',
            'processing',
            'needs-attention',
            'processed',
            'failed'
        )
    )
);

-- Prevent multiple local refunds from claiming the same Paystack refund ID.
CREATE UNIQUE INDEX IF NOT EXISTS idx_refunds_provider_refund_id
    ON refunds (provider_refund_id)
    WHERE provider_refund_id IS NOT NULL;

-- Retrieve refunds belonging to a payment.
CREATE INDEX IF NOT EXISTS idx_refunds_payment_created
    ON refunds (payment_id, created_at DESC, id DESC);

-- Support administrative refund auditing.
CREATE INDEX IF NOT EXISTS idx_refunds_requested_by
    ON refunds (requested_by);


-- Record returned items and the quantities approved for restocking.
CREATE TABLE IF NOT EXISTS refund_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    refund_id BIGINT NOT NULL REFERENCES refunds(id) ON DELETE RESTRICT,
    order_item_id BIGINT NOT NULL REFERENCES order_items(id) ON DELETE RESTRICT,

    quantity_returned INTEGER NOT NULL,
    quantity_to_restock INTEGER NOT NULL DEFAULT 0,
    restocked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT refund_items_quantity_check
        CHECK (quantity_returned > 0),

    CONSTRAINT refund_items_restock_check
        CHECK (
            quantity_to_restock >= 0
            AND quantity_to_restock <= quantity_returned
        ),

    CONSTRAINT refund_items_refund_order_item_unique
        UNIQUE (refund_id, order_item_id)
);

CREATE INDEX IF NOT EXISTS idx_refund_items_order_item
    ON refund_items (order_item_id);


-- Maintain an audit trail of provider and administrative status changes.
CREATE TABLE IF NOT EXISTS refund_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    refund_id BIGINT NOT NULL REFERENCES refunds(id) ON DELETE RESTRICT,

    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,

    changed_by BIGINT REFERENCES admin_users(id) ON DELETE RESTRICT,

    source VARCHAR(20) NOT NULL,
    note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT refund_history_status_check CHECK (
        new_status IN (
            'pending',
            'processing',
            'needs-attention',
            'processed',
            'failed'
        )
    ),

    CONSTRAINT refund_history_previous_status_check CHECK (
        previous_status IS NULL
        OR previous_status IN (
            'pending',
            'processing',
            'needs-attention',
            'processed',
            'failed'
        )
    ),

        CONSTRAINT refund_history_source_check CHECK (
        source IN ('admin', 'paystack', 'system')
    ),

        CONSTRAINT refund_history_admin_check CHECK (
        source <> 'admin' OR changed_by IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_refund_status_history_refund_created
    ON refund_status_history (refund_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_refund_status_history_changed_by
    ON refund_status_history (changed_by);