-- Establish customer identity and authentication foundations.
-- Guest checkout remains supported. Authentication fields are nullable
-- until a customer creates or links an account.

ALTER TABLE public.customers
    ADD COLUMN password_hash TEXT,
    ADD COLUMN google_subject TEXT,
    ADD COLUMN email_verified_at TIMESTAMPTZ,
    ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.customers
    ADD CONSTRAINT customers_session_version_nonnegative
    CHECK (session_version >= 0);


-- Preserve a permanent record of customer identity merges.
-- No foreign keys to merged customer IDs: those customer rows are deleted.

CREATE TABLE public.customer_identity_merges (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    canonical_customer_id BIGINT NOT NULL,
    merged_customer_id BIGINT NOT NULL UNIQUE,
    normalized_email VARCHAR(255) NOT NULL,
    orders_reassigned INTEGER NOT NULL DEFAULT 0,
    orphaned_avatar_public_id TEXT,
    merge_reason TEXT NOT NULL,
    merged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT customer_identity_merges_distinct_ids
        CHECK (canonical_customer_id <> merged_customer_id),

    CONSTRAINT customer_identity_merges_orders_nonnegative
        CHECK (orders_reassigned >= 0)
);


-- Merge duplicate customer records only when their normalized email,
-- name and phone numbers match. Abort if a duplicate group is ambiguous.

DO $$
DECLARE
    duplicate_group RECORD;
    canonical_customer RECORD;
    duplicate_customer RECORD;

    name_count INTEGER;
    phone_count INTEGER;
    reassigned_orders INTEGER;

    canonical_avatar_url TEXT;
    canonical_avatar_public_id TEXT;
BEGIN
    FOR duplicate_group IN
        SELECT LOWER(BTRIM(email)) AS normalized_email
        FROM public.customers
        GROUP BY LOWER(BTRIM(email))
        HAVING COUNT(*) > 1
    LOOP
        SELECT
            COUNT(DISTINCT LOWER(BTRIM(full_name)))::INTEGER,
            COUNT(
                DISTINCT REGEXP_REPLACE(phone, '[^0-9]', '', 'g')
            )::INTEGER
        INTO name_count, phone_count
        FROM public.customers
        WHERE LOWER(BTRIM(email)) = duplicate_group.normalized_email;

        IF name_count <> 1 OR phone_count <> 1 THEN
            RAISE EXCEPTION
                'Cannot safely merge duplicate customer email %: names or phone numbers differ',
                duplicate_group.normalized_email;
        END IF;

        -- Keep the oldest record as the canonical customer.
        SELECT *
        INTO STRICT canonical_customer
        FROM public.customers
        WHERE LOWER(BTRIM(email)) = duplicate_group.normalized_email
        ORDER BY created_at ASC, id ASC
        LIMIT 1;

        FOR duplicate_customer IN
            SELECT *
            FROM public.customers
            WHERE LOWER(BTRIM(email)) = duplicate_group.normalized_email
              AND id <> canonical_customer.id
            ORDER BY created_at ASC, id ASC
        LOOP
            -- Reassign historical orders before deleting the duplicate.
            UPDATE public.orders
            SET customer_id = canonical_customer.id
            WHERE customer_id = duplicate_customer.id;

            GET DIAGNOSTICS reassigned_orders = ROW_COUNT;

            -- Read the canonical avatar's current state on every iteration.
            SELECT avatar_url, avatar_public_id
            INTO canonical_avatar_url, canonical_avatar_public_id
            FROM public.customers
            WHERE id = canonical_customer.id;

            -- Transfer the duplicate's avatar only when the canonical
            -- customer does not already have an avatar.
            UPDATE public.customers
            SET
                avatar_url = CASE
                    WHEN canonical_avatar_url IS NULL
                         AND canonical_avatar_public_id IS NULL
                    THEN duplicate_customer.avatar_url
                    ELSE avatar_url
                END,
                avatar_public_id = CASE
                    WHEN canonical_avatar_url IS NULL
                         AND canonical_avatar_public_id IS NULL
                    THEN duplicate_customer.avatar_public_id
                    ELSE avatar_public_id
                END
            WHERE id = canonical_customer.id;

            -- Record the merge before deleting the duplicate.
            -- If its avatar was not retained, preserve its Cloudinary ID
            -- in the audit record for later cleanup.
            INSERT INTO public.customer_identity_merges (
                canonical_customer_id,
                merged_customer_id,
                normalized_email,
                orders_reassigned,
                orphaned_avatar_public_id,
                merge_reason
            )
            VALUES (
                canonical_customer.id,
                duplicate_customer.id,
                duplicate_group.normalized_email,
                reassigned_orders,
                CASE
                    WHEN canonical_avatar_url IS NULL
                         AND canonical_avatar_public_id IS NULL
                    THEN NULL
                    WHEN duplicate_customer.avatar_public_id
                         IS DISTINCT FROM canonical_avatar_public_id
                    THEN duplicate_customer.avatar_public_id
                    ELSE NULL
                END,
                'Automatic migration: matching normalized email, name and phone'
            );

            DELETE FROM public.customers
            WHERE id = duplicate_customer.id;
        END LOOP;
    END LOOP;
END;
$$;


-- Normalize stored email addresses after duplicate reconciliation.
UPDATE public.customers
SET email = LOWER(BTRIM(email))
WHERE email <> LOWER(BTRIM(email));


-- Enforce one customer identity per normalized email address.
CREATE UNIQUE INDEX customers_email_normalized_unique_idx
    ON public.customers (LOWER(BTRIM(email)));


-- Google identity is optional, but must be unique when present.
CREATE UNIQUE INDEX customers_google_subject_unique_idx
    ON public.customers (google_subject)
    WHERE google_subject IS NOT NULL;