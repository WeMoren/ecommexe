# EcommerceExe Storefront

The EcommerceExe storefront is the customer-facing web application for the EcommerceExe reusable e-commerce platform.

It is built with Next.js, React, TypeScript and CSS.

## 1. Technology Stack

- Next.js 16
- React 19
- TypeScript
- CSS Modules and global CSS
- Lucide React

## 2. Application Structure

The storefront is located in:

`apps/web/`

It includes:

- Homepage and product discovery.
- Header and navigation.
- Product listings and product details.
- Product image carousel.
- Shopping cart.
- Checkout.
- Payment verification.
- Shared cart state through CartProvider.

The backend API is maintained separately in `apps/api/`.

## 3. Requirements

Before running the storefront, install the project dependencies from the repository root:

```bash
npm install
```

The application also requires the EcommerceExe API and its PostgreSQL database to be configured and running for database-backed product and checkout functionality.

## 4. Environment Configuration

Create a local environment file:

```bash
cp apps/web/.env.example apps/web/.env.local
```

Configure:

`NEXT_PUBLIC_API_URL`

Example for local development:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

This is a public environment variable exposed to the browser. Never put API secrets, database credentials or private payment keys in this file.

## 5. Running the Application

From the repository root, start both the storefront and API:

```bash
npm run dev
```

To start only the storefront:

```bash
npm run dev:web
```

The storefront is available at:

`http://localhost:3000`

The backend API is expected at:

`http://localhost:5000`

Starting only the storefront does not start the API or PostgreSQL database.

## 6. Backend Connection

The storefront communicates with the Express API.

The API provides:

- `GET /api/health` — Health check.
- `GET /api/products` — Product listing.
- `GET /api/products/:id` — Product details.
- `POST /api/orders` — Order creation and checkout initialization.
- `GET /api/payments/verify` — Payment verification.

Payment webhooks are handled by the backend, not directly by the storefront.

The API base URL must match the value configured in `NEXT_PUBLIC_API_URL`.

## 7. Production Build

Build the storefront:

```bash
npm run build --workspace=web
```

Start the production application:

```bash
npm run start --workspace=web
```

Run the frontend lint check:

```bash
npm run lint --workspace=web
```

The current lint check has outstanding errors and warnings that must be resolved before treating the storefront as lint-clean.

## 8. Current Feature Status

Implemented:

- Homepage and storefront layout.
- Product listing and detail interfaces.
- Product API integration.
- Shopping cart.
- Checkout interface.
- Payment verification interface.
- Product image carousel component.

Still under development:

- Functional category navigation and category filtering.
- Compact carousel placement and final presentation.
- Customer registration and account management.
- Product reviews and ratings.
- Additional storefront refinements.

Checkout currently relies on the backend's Paystack test-mode integration. Live payment support is not yet enabled.

## 9. Development Guidelines

- Keep product catalogue data in the backend database rather than hardcoding it into frontend components.
- Use the backend API as the source of truth for product prices and stock availability.
- Do not trust frontend calculations for inventory or payment confirmation.
- Keep secrets in server-side environment configuration.
- Maintain responsive layouts across desktop, tablet and mobile screens.
- Verify storefront changes against the running API.
- Run lint and production build checks before committing significant frontend changes.

## 10. Related Documentation

For more information, see:

- Root `README.md` — Project overview and setup.
- `PROJECTSTATE.md` — Current implementation status and roadmap.
- `docs/ARCHITECTURE.md` — Application architecture.
- `docs/API.md` — Backend API documentation.
- `docs/DATABASE.md` — Database structure and migrations.
- `docs/PAYMENTS.md` — Paystack integration.
- `docs/INVENTORY.md` — Inventory and reservation workflows.
- `docs/TESTING.md` — Testing instructions.
- `docs/DEPLOYMENT.md` — Deployment preparation.
