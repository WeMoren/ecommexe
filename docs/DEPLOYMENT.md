# EcommerceExe Deployment Documentation

## 1. Overview

EcommerceExe is a monorepo containing two deployable applications:

- Storefront: Next.js application in `apps/web`.
- Backend API: Express and TypeScript application in `apps/api`.

The applications require a PostgreSQL database and environment-specific configuration.

Production deployment must be configured independently for the storefront, API and database.

## 2. Deployment Requirements

Before deployment, prepare:

- A production PostgreSQL database.
- A Node.js environment compatible with the project dependencies.
- A hosting environment for the Express API.
- A hosting environment that supports Next.js.
- A production domain and HTTPS configuration.
- Production environment variables.
- A backup and database recovery plan.

## 3. Environment Configuration

### API Environment Variables

Configure the following variables in the API hosting environment:

| Variable | Purpose |
|---|---|
| PORT | API server port supplied by the hosting platform. |
| WEB_ORIGIN | Public storefront origin allowed by CORS. |
| DB_HOST | PostgreSQL server hostname. |
| DB_PORT | PostgreSQL server port. |
| DB_NAME | Production database name. |
| DB_USER | Database username. |
| DB_PASSWORD | Database password. |
| JWT_SECRET | Secret used to sign authentication tokens. |
| OWNER_NAME | Name used when creating the initial owner account. |
| OWNER_EMAIL | Email used when creating the initial owner account. |
| OWNER_PASSWORD | Password used when creating the initial owner account. |
| PAYSTACK_SECRET_KEY | Paystack server-side secret key. |
| PAYSTACK_WEBHOOK_SECRET | Secret used to validate Paystack webhook signatures. |

Use strong, unique production secrets.

Never commit production credentials or place server-side secrets in frontend environment variables.

### Storefront Environment Variables

Configure:

`NEXT_PUBLIC_API_URL`

Set it to the public base URL of the deployed API.

This variable is exposed to the browser and must not contain secrets.

## 4. Database Preparation

Create the production PostgreSQL database and configure its connection details.

Apply the database migrations:

```bash
npm run db:migrate --workspace=api
```

Check migration status:

```bash
npm run db:status --workspace=api
```

For a fresh database, use migrations rather than the baseline command.

The baseline command is intended only for an existing database that already has the required schema but lacks migration history.

Back up the database before applying production schema changes.

## 5. Product Catalogue

The product catalogue is maintained separately from the storefront interface.

Its source data is located at:

`apps/api/src/data/catalogue.ts`

The seed script is:

`apps/api/src/scripts/seedProducts.ts`

The seed command is:

```bash
npm run seed:products --workspace=api
```

Run the seed process only when the production catalogue needs to be populated or updated.

Review the seed script's behaviour and database state before running it against production.

## 6. Build Applications

Install dependencies from the repository root:

```bash
npm install
```

Build the API:

```bash
npm run build --workspace=api
```

Build the storefront:

```bash
npm run build --workspace=web
```

Build both applications:

```bash
npm run build
```

Resolve build errors before deploying.

## 7. Starting the Applications

Start the compiled API:

```bash
npm run start --workspace=api
```

Start the compiled storefront:

```bash
npm run start --workspace=web
```

Configure the hosting platforms to use the appropriate workspace, build command, start command and environment variables.

The API must be reachable by the storefront through its configured public URL.

## 8. API and Storefront Configuration

Configure CORS to allow requests from the deployed storefront origin.

Set `WEB_ORIGIN` to the exact production storefront origin.

Set `NEXT_PUBLIC_API_URL` to the deployed API base URL.

Use HTTPS for public application traffic.

Confirm that the API health endpoint is reachable:

`/api/health`

Verify product browsing and product detail requests from the deployed storefront.

## 9. Paystack Production Readiness

The current checkout implementation supports Paystack test credentials only.

It requires a secret key beginning with `sk_test_`.

Live payments are not enabled by the current checkout implementation.

Before accepting real payments:

- Implement and verify live-mode support.
- Configure production Paystack credentials securely.
- Configure the production webhook URL in Paystack.
- Verify webhook signature handling.
- Test successful, failed and abandoned payment scenarios.
- Verify inventory consumption and reservation release.
- Confirm payment and order records remain consistent.
- Complete the required Paystack business and settlement setup.

Configure the bank account that will receive settlements securely in the official Paystack dashboard when settlement setup is required. Never share bank account details or payment secrets in source control.

## 10. Post-Deployment Verification

After deployment, verify:

- The storefront loads successfully.
- The API health endpoint responds.
- PostgreSQL connections work.
- Product listings and product details load.
- Product images load correctly.
- Cart operations work.
- Checkout validation works.
- Inventory reservations are created correctly.
- Payment verification behaves correctly in the supported test environment.
- Webhook processing is protected and idempotent.
- Error responses do not expose secrets or sensitive server details.
- HTTPS and CORS are configured correctly.

Do not accept real customer payments until live payment support has been implemented and verified.

## 11. Security and Operations

- Keep production secrets in the hosting provider's environment configuration.
- Never commit `.env` files.
- Use a dedicated production database user with appropriate permissions.
- Restrict database access to trusted application services.
- Keep dependencies updated.
- Monitor application errors and server availability.
- Back up the production database regularly.
- Test database restoration procedures.
- Review logs without exposing customer information or credentials.
- Apply database migrations carefully and retain recovery options.

## 12. Current Deployment Status

Implemented:

- Separate storefront and API applications.
- Production build commands.
- PostgreSQL migrations.
- Environment-based configuration.
- API health endpoint.
- Paystack test-mode checkout integration.

Still required for production readiness:

- Production hosting configuration.
- Production database provisioning.
- Production environment variable setup.
- Domain and HTTPS configuration.
- Live Paystack support and verification.
- Production webhook configuration.
- Deployment smoke tests.
- Backup and monitoring configuration.
