# EcommerceExe — Project State & Development Blueprint

Last updated: 25 December 2026

## 1. Project Overview

EcommerceExe (EcommExe) is a reusable e-commerce application designed to be deployed separately for individual business clients.

Each client deployment will have its own:

- Storefront.
- Product catalogue.
- Customer accounts.
- Orders and payments.
- Store owner account.
- Admin dashboard.
- Database and configuration.

The current architecture is a separate deployment per client, not a multi-tenant SaaS platform.

## 2. Technology Stack

### Frontend
- Next.js 16.
- React 19.
- TypeScript.
- CSS Modules and global CSS.
- Lucide React.

### Backend
- Node.js.
- Express 5.
- TypeScript.
- PostgreSQL.
- bcryptjs.
- JSON Web Tokens (JWT).

### Payments
- Paystack.

### Project structure
- `apps/web` — Storefront.
- `apps/api` — Backend API.
- `docs` — Project documentation.
- `database-schema.sql` — Database schema reference.
- `PROJECTSTATE.md` — Project state and development blueprint.

## 3. Product Catalogue

### Existing implementation
- Product catalogue source: `apps/api/src/data/catalogue.ts`.
- Product seeding script: `apps/api/src/scripts/seedProducts.ts`.
- Seed command: `npm run seed:products --workspace=api`.
- Products and categories are stored in PostgreSQL.
- Product API endpoints support listing products and retrieving individual products.

### Requirements
- Support at least 200 products across multiple department-store categories.
- Store products in PostgreSQL.
- Products must have categories, names, descriptions, prices, SKUs, slugs and images.
- Support product search and category filtering.
- Support pagination.
- Support discounts and product ratings.
- Product data must not be hardcoded into frontend components.

### Remaining work
- Verify the current database product count.
- Verify catalogue import and seed behaviour against the active database.
- Confirm product image coverage and quality.
- Complete storefront search, filtering and pagination integration.

## 4. Storefront

### Existing implementation
- Homepage.
- Header and navigation.
- Footer.
- Cart provider.
- Product image carousel component.
- Product listing and detail pages.
- Cart page.
- Checkout page.
- Checkout verification page.
- Product API integration.

### Requirements
- Responsive design.
- Product listings and product details.
- Category navigation and functional category pages.
- Product search.
- Shopping cart.
- Checkout.
- Compact product image carousel.
- Product availability and stock status.
- Customer registration and login.

### Outstanding storefront tasks
- Fix category navigation links that currently lead to empty category pages.
- Ensure category pages display their corresponding products.
- Verify the placement and compact presentation of the product image carousel.
- Complete customer account interfaces.
- Continue storefront integration and responsive refinements.

### Known code-quality issues
The frontend lint command currently reports six errors and two warnings.

Reported issues include:
- Unescaped text in the cart page.
- State updates inside effects in `CartProvider` and `CurrentYear`.
- Internal navigation links in `Footer` that should use Next.js `Link`.
- Two image optimization warnings involving `<img>` elements.

These issues remain to be corrected and rechecked.

## 5. Customer Accounts

Customer authentication and account management remain planned functionality.

Customers must eventually be able to:

- Register accounts.
- Log in and log out.
- Recover forgotten passwords securely.
- Manage their profiles.
- Manage delivery information.
- View order history.
- Access order details.

Customer authentication must be separate from admin authentication.

Password recovery must use secure, expiring, one-time reset tokens. Never expose whether an email address is registered.

## 6. Product Reviews and Ratings

Product reviews and ratings remain planned functionality.

Customers must eventually be able to:

- Submit product reviews.
- Give products ratings.
- Edit their own reviews.
- View reviews on product pages.

Requirements:

- Store individual reviews in a dedicated database table.
- Prevent duplicate reviews by the same customer for the same product.
- Support review moderation.
- Identify verified purchases where applicable.
- Calculate and display average ratings and review counts.

Individual review storage and review workflows have not yet been implemented and verified.

## 7. Inventory Management

### Existing implementation

The backend inventory service is located at:

`apps/api/src/services/inventory.ts`

Implemented functionality includes:

- Inventory availability calculations.
- Physical stock and reserved stock tracking.
- Inventory reservations associated with orders.
- Product record locking during inventory operations.
- Database transactions for stock operations.
- Reservation expiry tracking.
- Reservation consumption after confirmed payment.
- Physical stock deductions.
- Inventory movement recording.
- Reservation release after confirmed payment failure or abandonment.
- Protection against duplicate reservation consumption.
- Transaction rollback when multi-product stock operations fail.

Reservations have a 30-minute expiry period. Elapsed time alone must not be treated as proof that a payment has failed.

### Automated tests

Dedicated inventory tests exist at:

`apps/api/tests/inventory.test.ts`

The inventory test suite previously passed 14 tests.

The test environment uses a separate PostgreSQL database:

`ecommexe_test_db`

### Remaining work

- Administrative stock management interface.
- Manual stock adjustments.
- Restocking operations.
- Damaged and returned stock management.
- Configurable low-stock alerts.
- Out-of-stock alerts.
- Inventory movement history in the dashboard.
- Administrative inventory reports.

## 8. Orders and Checkout

### Existing implementation

The backend supports order creation through:

`POST /api/orders`

Implemented checkout workflows include:

- Customer and delivery information validation.
- Product and quantity validation.
- Server-side product pricing.
- Order and order-item creation.
- Idempotency-key validation.
- Inventory reservation during order creation.
- Paystack test transaction initialization.

Checkout requires an `Idempotency-Key` containing a valid UUID.

The backend validates submitted product information and does not rely on frontend prices as the final source of truth.

### Remaining work

- Broader automated order tests.
- Full order lifecycle management.
- Administrative order management.
- Order cancellation and fulfillment workflows.
- End-to-end checkout verification.

## 9. Payments — Paystack

### Existing implementation

Payment routes include:

- `GET /api/payments/verify`
- `POST /api/payments/webhook`

Implemented functionality includes:

- Paystack transaction initialization.
- Payment reference validation.
- Transaction verification.
- Amount and currency validation.
- Webhook signature verification.
- Raw request body preservation for webhook validation.
- Duplicate webhook processing protection.
- Payment and order status updates.
- Inventory consumption after confirmed payment.
- Inventory release after confirmed payment failure or abandonment.

The current checkout implementation supports Paystack test credentials only.

The API requires a test secret key beginning with `sk_test_`.

Live payment processing is not enabled by the current checkout implementation.

### Remaining work

- Implement and verify live-mode payment support.
- Configure production Paystack credentials securely.
- Configure and verify the production webhook.
- Perform end-to-end payment testing.
- Verify all payment and order status transitions.
- Complete production settlement configuration.

Paystack settlement bank details must be configured securely in the official Paystack dashboard when settlement setup is reached. Never store bank credentials in source code.

## 10. Admin Authentication and Permissions

### Existing implementation

Relevant files:

- `apps/api/src/routes/adminAuth.ts`
- `apps/api/src/middleware/requireAdmin.ts`
- `apps/api/src/scripts/createOwner.ts`

Existing authentication code includes:

- bcrypt password hashing.
- JWT-based authentication.
- Eight-hour token expiry.
- Active admin account checks.
- Generic authentication failure responses.
- Initial owner account creation.
- Duplicate owner email prevention.
- Password length validation.
- Super-admin account creation.

Admin login code exists, but its router is not mounted in the main API server. Therefore, the login endpoint is not currently available through the running API.

### Roles

`super_admin`
- Store owner.
- Full access to store administration.
- Can create and deactivate staff accounts.
- Can manage products, categories, inventory, orders, payments and settings.

`admin`
- Staff account.
- Permissions must be configurable according to assigned responsibilities.
- Must not automatically receive unrestricted owner privileges.

### Remaining work

- Mount and verify the admin authentication router.
- Implement protected admin routes.
- Complete role-based authorization.
- Implement staff account management.
- Implement secure password recovery.
- Add automated authentication and authorization tests.

## 11. Admin Dashboard

The dashboard remains a major planned feature.

It must eventually support:

- Sales overview.
- Orders and payment management.
- Product management.
- Category management.
- Inventory management.
- Low-stock alerts.
- Customer management.
- Review moderation.
- Staff account management.
- Store settings.

Access must be controlled by authentication and role permissions.

The complete dashboard interface and its management workflows remain outstanding.

## 12. Database Architecture

PostgreSQL is the primary database.

The API connects through environment variables using:

`apps/api/src/config/database.ts`

### Existing database tables

The documented schema contains ten tables:

1. `admin_users`
2. `categories`
3. `customers`
4. `inventory_movements`
5. `inventory_reservations`
6. `order_items`
7. `orders`
8. `payments`
9. `products`
10. `schema_migrations`

### Version-controlled migrations

Migration files are located in:

`apps/api/src/migrations/`

Existing migrations:

1. `001_initial_schema.sql`
2. `002_inventory_reservations.sql`
3. `003_order_paid_payment.sql`
4. `004_order_inventory_reserved.sql`

Migration checksums are recorded in `schema_migrations`.

### Database commands

Check migration status:

`npm run db:status --workspace=api`

Apply migrations:

`npm run db:migrate --workspace=api`

Baseline an existing database with the required schema but without migration history:

`npm run db:baseline --workspace=api`

The baseline command is not a replacement for migrations on a fresh database.

### Remaining work

- Continue reviewing schema constraints and indexes.
- Verify database setup on a fresh installation.
- Verify production migration and recovery procedures.
- Extend the schema when customer reviews and other planned features are implemented.

## 13. API Structure

The Express API currently exposes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API health check |
| GET | `/api/products` | List products |
| GET | `/api/products/:id` | Retrieve a product |
| POST | `/api/orders` | Create an order and initialize checkout |
| GET | `/api/payments/verify` | Verify a payment |
| POST | `/api/payments/webhook` | Process Paystack webhooks |

Admin authentication code exists but its router is not mounted.

The API also uses security middleware, CORS configuration, rate limiting and request validation.

## 14. Testing

### Existing testing infrastructure

- Dedicated inventory automated tests.
- Separate PostgreSQL test database.
- Frontend ESLint command.
- API TypeScript build command.
- Storefront production build command.
- Root production build command.

### Important commands

Inventory tests:

`cd apps/api`

`DOTENV_CONFIG_PATH=.env.test node --import tsx --import dotenv/config --test tests/inventory.test.ts`

Frontend lint:

`npm run lint --workspace=web`

API build:

`npm run build --workspace=api`

Storefront build:

`npm run build --workspace=web`

Complete build:

`npm run build`

### Outstanding testing

- Product API tests.
- Customer and order validation tests.
- Checkout integration tests.
- Payment verification tests.
- Webhook integration tests.
- Authentication tests.
- Admin authorization tests.
- Frontend component and interaction tests.
- End-to-end storefront and checkout tests.

Keep test and production databases separate.

## 15. Security

- Hash passwords; never store plaintext passwords.
- Keep secrets in environment variables.
- Validate and sanitize API inputs.
- Use protected admin routes.
- Apply rate limiting.
- Use secure payment verification.
- Prevent unauthorized inventory and order modifications.
- Protect customer information.
- Never commit real environment files or credentials.
- Verify payment status before changing inventory.
- Use database transactions for related financial and inventory operations.

Environment templates:

- `apps/api/.env.example`
- `apps/web/.env.example`

These files must contain placeholders only, never real credentials.

## 16. Client Replication Strategy

EcommerceExe is intended to be reusable for multiple businesses.

Each client receives a separate deployment with its own:

- Database.
- Environment configuration.
- Owner account.
- Product catalogue.
- Domain.
- Branding.

Client data must never be shared across separate deployments.

## 17. Documentation

Project documentation is maintained in the `docs/` directory.

Current documentation:

- `docs/ARCHITECTURE.md`
- `docs/DATABASE.md`
- `docs/API.md`
- `docs/AUTHENTICATION.md`
- `docs/PAYMENTS.md`
- `docs/INVENTORY.md`
- `docs/TESTING.md`
- `docs/DEPLOYMENT.md`

The root `README.md` provides the project introduction and setup overview.

The storefront also has its own application README, which remains to be reviewed and updated.

## 18. Development Roadmap

The agreed development sequence is:

1. Establish and document the product database and catalogue.
2. Complete inventory management.
3. Complete orders and checkout.
4. Complete payment integration.
5. Build the admin dashboard and management workflows.
6. Complete customer registration, authentication and password recovery.
7. Implement product reviews and ratings.
8. Complete storefront integration and responsive refinements.
9. Implement comprehensive security checks and end-to-end testing.
10. Prepare and verify reusable client deployment.

The first four major areas have substantial backend implementation. The admin dashboard and remaining customer-facing functionality are the next major development priorities.

## 19. Current Repository Status

### Implemented
- Next.js storefront.
- Express API.
- PostgreSQL connection configuration.
- Product catalogue source and seed script.
- Product API routes.
- Version-controlled database migrations.
- Database migration tracking.
- Order creation and checkout validation.
- Inventory reservations and consumption.
- Inventory movement recording.
- Paystack test-mode payment initialization.
- Payment verification and webhook processing.
- Admin authentication implementation.
- Owner creation script.
- Automated inventory tests.
- Project and deployment documentation.
- Environment example templates.

### Partially implemented or requiring further verification
- Storefront category navigation and filtering.
- Product image carousel placement.
- Complete checkout and payment end-to-end behaviour.
- Admin authentication route registration.
- Role-based authorization.
- Production database setup.
- Production deployment configuration.

### Not yet completed
- Admin dashboard.
- Full inventory administration interface.
- Customer registration and authentication.
- Customer account management.
- Product review system.
- Complete order administration.
- Live Paystack payment support.
- Comprehensive automated integration and end-to-end tests.
- Production deployment and operational monitoring.

---

**Project rule:** Update this document whenever a major feature is implemented, changed or verified. Distinguish completed functionality from files that merely exist. Keep this document consistent with the actual codebase and agreed product requirements.
