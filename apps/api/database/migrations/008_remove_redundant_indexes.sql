ALTER TABLE products
    DROP CONSTRAINT products_sku_unique,
    DROP CONSTRAINT products_slug_unique;

DROP INDEX IF EXISTS idx_admin_users_email;