# EcommerceExe Testing Documentation

## 1. Overview

EcommerceExe uses automated tests, lint checks and production builds to verify application reliability.

Testing covers backend functionality, inventory operations, frontend code quality and production builds.

## 2. Backend Tests

The API is built with TypeScript and Express.

Backend tests are located in:

`apps/api/tests/`

### Inventory Tests

The inventory service has a dedicated automated test suite covering:

- Stock availability calculations.
- Successful inventory reservations.
- Reservation consumption.
- Duplicate consumption prevention.
- Reservation release.
- Insufficient stock.
- Inactive products.
- Missing and mismatched reservations.
- Transaction rollback.
- Legacy paid orders.

Run the inventory tests from the API workspace:

```bash
cd apps/api
DOTENV_CONFIG_PATH=.env.test node --import tsx --import dotenv/config --test tests/inventory.test.ts
```

The inventory test suite previously passed 14 tests.

### Test Database

Inventory tests require PostgreSQL.

Use a separate test database:

`ecommexe_test_db`

Configure its connection details in:

`apps/api/.env.test`

The test environment file is ignored by Git and must not be committed.

Never point automated tests at the production database.

## 3. Frontend Linting

The storefront uses Next.js, React and TypeScript.

Run the frontend lint check from the project root:

```bash
npm run lint --workspace=web
```

The current lint check reports errors involving:

- Unescaped text in the cart page.
- State updates inside effects in CartProvider and CurrentYear.
- Internal navigation links in Footer that should use Next.js Link.

It also reports two image optimization warnings involving `<img>` elements.

These issues are pending correction. The frontend lint check should not currently be considered clean.

## 4. TypeScript and Build Checks

Build the API:

```bash
npm run build --workspace=api
```

Build the storefront:

```bash
npm run build --workspace=web
```

Build both applications using the root command:

```bash
npm run build
```

A successful build verifies that the applications can be compiled for production, but does not guarantee that every runtime workflow works correctly.

## 5. Recommended Verification Sequence

Before committing significant changes:

1. Run the relevant automated tests.
2. Run the frontend lint check when frontend files change.
3. Build the API when backend files change.
4. Build the storefront when frontend files change.
5. Run the complete root build to verify both applications.
6. Review Git changes before committing.

## 6. Checkout and Payment Testing

Checkout and payment changes require additional verification.

Test scenarios should include:

- Valid customer and delivery information.
- Valid product selections and quantities.
- Insufficient inventory.
- Duplicate checkout requests.
- Invalid or missing idempotency keys.
- Paystack test transaction initialization.
- Successful payment verification.
- Failed and abandoned payments.
- Invalid payment references.
- Invalid payment amounts or currencies.
- Duplicate webhook delivery.
- Inventory consumption after confirmed payment.
- Inventory release after confirmed payment failure.

Use Paystack test credentials during development.

Never test payment flows using production credentials against real customer transactions.

## 7. Database Testing and Migrations

Database-related changes should be tested against a separate development or test database.

Check migration status:

```bash
npm run db:status --workspace=api
```

Apply pending migrations:

```bash
npm run db:migrate --workspace=api
```

Do not use the baseline command as a substitute for migrations on a fresh database.

## 8. Current Testing Status

Implemented:

- Automated inventory service tests.
- Database-backed inventory test setup.
- Frontend lint command.
- API TypeScript build command.
- Frontend production build command.
- Root production build command.

Known issues:

- Frontend lint currently reports six errors and two warnings.
- The reported lint issues still need to be corrected and rechecked.

Further testing planned:

- Automated product API tests.
- Customer and order validation tests.
- Checkout integration tests.
- Paystack verification tests.
- Webhook integration tests.
- Authentication tests.
- Admin authorization tests.
- Frontend component and interaction tests.
- End-to-end storefront and checkout tests.

## 9. Testing Safety Rules

- Keep test and production databases separate.
- Never commit environment files containing secrets.
- Use Paystack test credentials during development.
- Do not assume a successful build means every runtime workflow works.
- Verify payment status before changing inventory.
- Review database changes before applying migrations to production.
