
CREATE TABLE customer_pending_registrations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  password_hash TEXT NOT NULL,
  verification_token_hash CHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT customer_pending_registrations_email_normalized_check
    CHECK (email = LOWER(BTRIM(email))),

  CONSTRAINT customer_pending_registrations_token_hash_check
    CHECK (verification_token_hash ~ '^[a-f0-9]{64}$'),

  CONSTRAINT customer_pending_registrations_expiration_check
    CHECK (expires_at > created_at)
);

CREATE UNIQUE INDEX customer_pending_registrations_email_unique_idx
  ON customer_pending_registrations (email);

CREATE UNIQUE INDEX customer_pending_registrations_token_hash_unique_idx
  ON customer_pending_registrations (verification_token_hash);

CREATE INDEX customer_pending_registrations_expiration_idx
  ON customer_pending_registrations (expires_at);
