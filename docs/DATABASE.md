# EcommerceExe Database Documentation

## 1. Overview

EcommerceExe uses PostgreSQL as its primary relational database.

The database stores product catalogue information, customer records, orders, payments and inventory data.

The database schema is maintained through SQL migration files located in:

`apps/api/database/migrations/`

The root `database-schema.sql` file provides a reference for the database structure.

## 2. Database Tables

The application currently defines the following tables:

| Table | Purpose |
|---|---|
| admin_users | Stores administrative user accounts. |
| categories | Stores product categories. |
| customers | Stores customer information. |
| products | Stores product catalogue information. |
| orders | Stores customer orders and order status. |
| order_items | Stores individual products belonging to orders. |
| payments | Stores payment transaction records. |
| inventory_movements | Records changes to physical inventory. |
| inventory_reservations | Tracks stock reserved for pending orders. |
| schema_migrations | Tracks applied database migrations and checksums. |

## 3. Database Relationships

The principal relationships include:

- A category can contain multiple products.
- A customer can have multiple orders.
- An order can contain multiple order items.
- An order can have associated payment records.
- Products are referenced by order items.
- Inventory reservations associate products with orders.
- Inventory movements record stock changes.
- Administrative accounts are stored separately from customer accounts.

Foreign keys and database constraints enforce the relationships defined in the SQL schema.

## 4. Migration Structure

Database migrations are stored in:

`apps/api/database/migrations/`

Current migration files:

| Migration | Description |
|---|---|
| 001_initial_schema.sql | Creates the initial database structure. |
| 002_inventory_reservations.sql | Adds inventory reservation support. |
| 003_order_paid_payment.sql | Adds payment-related order updates. |
| 004_order_inventory_reserved.sql | Adds order inventory reservation support. |

Migrations are applied in numerical order.

The migration system records each applied migration and its SHA-256 checksum in `schema_migrations`.

If an already-applied migration is modified, the migration system detects the checksum mismatch and stops rather than silently accepting the change.

## 5. Database Configuration

The API reads its PostgreSQL connection settings from environment variables.

| Variable | Purpose |
|---|---|
| DB_HOST | PostgreSQL server hostname. |
| DB_PORT | PostgreSQL server port. |
| DB_NAME | Database name. |
| DB_USER | Database username. |
| DB_PASSWORD | Database password. |

Default connection settings include:

- Host: localhost
- Port: 5432
- Database: ecommexe_db
- User: postgres

The database password must be supplied through the local environment.

## 6. Database Setup

Create the PostgreSQL database before running migrations.

Check migration status:

```bash
npm run db:status --workspace=api
```

Apply pending migrations:

```bash
npm run db:migrate --workspace=api
```

The migration command applies pending migrations in transactions.

### Existing databases

If a database already contains the required schema but has no migration history, use the baseline process.

First inspect its structure and migration status:

```bash
npm run db:status --workspace=api
```

Then, where appropriate, run:

```bash
npm run db:baseline --workspace=api
```

The baseline operation verifies the required tables and records the initial migration in migration history. It does not recreate existing tables or modify existing records.

Do not baseline an empty or incorrectly configured database.

## 7. Product Catalogue Seeding

Product catalogue data is maintained separately from frontend components.

The catalogue source is located at:

`apps/api/src/data/catalogue.ts`

The product seeding script is:

`apps/api/src/scripts/seedProducts.ts`

Run the seeding command from the repository root:

```bash
npm run seed:products --workspace=api
```

Product records should be managed through the database and seeding workflow rather than hardcoded into storefront components.

The catalogue is designed to support at least 200 products across multiple retail categories.

## 8. Inventory Data

Inventory management uses three important concepts:

### Physical stock

The actual stock quantity recorded for a product.

### Inventory reservations

Stock temporarily reserved for orders awaiting payment confirmation.

Reservations prevent multiple pending orders from claiming the same available units.

### Inventory movements

Records changes to physical stock, supporting inventory tracking and auditing.

Available stock accounts for quantities already reserved.

A successful payment consumes the corresponding reservation and updates physical stock.

## 9. Testing Database

Inventory tests use a separate PostgreSQL test database.

The test environment is configured independently from the development database.

Example test command, run from the repository root:

```bash
cd apps/api
DOTENV_CONFIG_PATH=.env.test node --import tsx --import dotenv/config --test tests/inventory.test.ts
```

Never run destructive tests against the production database.

## 10. Database Safety

- Keep database credentials out of source control.
- Use separate databases for development, testing and production.
- Back up important database records.
- Review migrations before applying them to production.
- Do not modify an already-applied migration without considering checksum validation.
- Use new numbered migration files for subsequent schema changes.
- Never use the baseline command as a substitute for normal migrations on a fresh database.
