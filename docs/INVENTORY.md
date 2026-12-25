# EcommerceExe Inventory Documentation

## 1. Overview

EcommerceExe includes a backend inventory management service built with TypeScript and PostgreSQL.

The inventory service manages product availability, stock reservations, reservation consumption and inventory movements.

Its implementation is located at:

`apps/api/src/services/inventory.ts`

## 2. Inventory Concepts

The inventory system distinguishes between physical stock and reserved stock.

### Physical stock

The actual quantity of a product recorded in the database.

### Reserved stock

The quantity temporarily allocated to orders that are awaiting payment confirmation.

### Available stock

The quantity available for new orders after accounting for existing reservations.

The general calculation is:

`Available stock = Physical stock - Active reserved stock`

This prevents multiple pending orders from claiming the same available units.

## 3. Inventory Reservations

When a customer submits an order, the backend checks product availability and attempts to reserve the requested quantities.

The reservation process:

1. Validates the order and requested products.
2. Locks the relevant product records during inventory operations.
3. Checks available quantities.
4. Creates inventory reservations.
5. Associates reservations with the corresponding order.
6. Uses database transactions to protect data consistency.

Reservations have a 30-minute expiry period.

The expiry period alone must not be treated as proof that a payment has failed.

Payment status must be checked before releasing stock associated with an uncertain transaction.

## 4. Reservation Consumption

When payment is successfully verified, the backend consumes the corresponding inventory reservation.

The process:

1. Identifies the reservation associated with the order.
2. Validates the reservation and requested quantities.
3. Reduces the physical stock quantity.
4. Records the inventory movement.
5. Marks the reservation as consumed.
6. Updates the order's payment state.

The operation is designed to prevent the same reservation from reducing stock more than once.

## 5. Reservation Release

Reservations can be released when a payment is confirmed as failed or abandoned.

Releasing a reservation makes its quantity available for future orders without reducing physical stock.

The service must not release stock solely because the reservation's 30-minute period has elapsed.

Uncertain payment states require verification before inventory is released.

## 6. Inventory Movements

The `inventory_movements` table records changes to physical product stock.

Inventory movements provide a record of stock changes and support future inventory auditing.

Successful order fulfillment through confirmed payment records the corresponding stock deduction.

Future administrative inventory operations should also record their stock changes through the inventory service.

## 7. Database Tables

The inventory system primarily uses:

| Table | Purpose |
|---|---|
| products | Stores physical product stock quantities. |
| inventory_reservations | Tracks quantities reserved for orders. |
| inventory_movements | Records physical stock changes. |
| orders | Associates inventory reservations with customer orders. |
| order_items | Stores the quantities ordered for each product. |

## 8. Concurrency and Transaction Safety

Inventory operations must remain safe when multiple customers attempt to purchase the same product.

The service uses database locking and transactions to protect stock availability.

The implementation also handles situations such as:

- Insufficient available stock.
- Inactive products.
- Missing orders.
- Missing reservations.
- Mismatched reservation quantities.
- Unexpected reservations.
- Duplicate consumption attempts.
- Database errors during multi-product stock deductions.

Failed transactional operations must not leave partial stock deductions behind.

## 9. Automated Testing

Inventory functionality has dedicated automated tests.

The test suite covers:

- Successful stock reservation.
- Available stock calculations.
- Successful reservation consumption.
- Idempotent inventory consumption.
- Reservation release.
- Products without tracked inventory.
- Missing reservation rejection.
- Unexpected or mismatched reservations.
- Inactive products.
- Legacy paid orders.
- Rollback of earlier deductions when a later operation fails.
- Missing orders.
- Released reservations.

The inventory test suite previously passed 14 tests.

Run the tests from the API workspace:

```bash
cd apps/api
DOTENV_CONFIG_PATH=.env.test node --import tsx --import dotenv/config --test tests/inventory.test.ts
```

The test environment must use a separate PostgreSQL test database.

## 10. Current Implementation Status

Implemented:

- Inventory availability calculations.
- Inventory reservations.
- Reservation expiry tracking.
- Reservation consumption.
- Reservation release.
- Physical stock deductions after confirmed payment.
- Inventory movement recording.
- Transaction safety.
- Inventory-specific automated tests.

Planned:

- Administrative stock management interface.
- Manual stock adjustments.
- Restocking operations.
- Damaged and returned stock management.
- Low-stock alerts.
- Out-of-stock alerts.
- Inventory movement history in the dashboard.
- Administrative inventory reports.

## 11. Inventory Safety Rules

- Never trust frontend stock calculations as the final availability check.
- Always validate stock on the backend.
- Never deduct physical stock before confirmed payment.
- Never consume the same reservation twice.
- Never release reserved stock based only on elapsed time.
- Use database transactions for related inventory changes.
- Keep an auditable record of physical stock movements.
