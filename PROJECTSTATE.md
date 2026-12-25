
# EcommerceExe — Project State & Development Blueprint

Last updated: 24 December 2026

## 1. Project Overview

EcommerceExe (EcommExe) is a reusable ecommerce application designed to be deployed separately for individual business clients.

Each client deployment will have its own:
- Storefront
- Product catalogue
- Customer accounts
- Orders and payments
- Store owner account
- Admin dashboard
- Database and configuration

The current architecture is a separate deployment per client, not a multi-tenant SaaS platform.

## 2. Technology Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- CSS Modules and global CSS
- Lucide React

### Backend
- Node.js
- Express 5
- TypeScript
- PostgreSQL
- bcryptjs
- JSON Web Tokens (JWT)

### Payments
- Paystack

### Project structure
- `apps/web` — Storefront
- `apps/api` — Backend API
- `docs` — Project documentation
- `PROJECTSTATE.md` — Project state and development blueprint

## 3. Product Catalogue

### Verified status
- 204 catalogue records.
- 9 product categories.
- Catalogue stored in `apps/api/src/data/catalogue.ts`.
- Product seeding script exists at `apps/api/src/scripts/seedProducts.ts`.

The seeding script validates duplicate SKUs and slugs, checks category references, prevents conflicting existing records and uses database transactions.

### Requirements
- Store products in PostgreSQL.
- Support at least 200 products.
- Products must have categories, names, descriptions, prices, SKUs, slugs and images.
- Support product search and category filtering.
- Support pagination.
- Support discounts and product ratings.
- Product data must not be hardcoded into frontend components.

## 4. Storefront

### Existing files
- Homepage
- Header and navigation
- Footer
- Cart provider
- Product image carousel component
- Product data
- Cart page
- Checkout page
- Product pages

### Requirements
- Responsive design.
- Product listings and product details.
- Category navigation.
- Product search.
- Shopping cart.
- Checkout.
- Compact product image carousel.
- Correct category navigation and category pages.
- Product availability and stock status.
- Customer registration and login.

### Outstanding storefront tasks
- Verify and fix category navigation.
- Ensure category pages display their products.
- Integrate the storefront fully with the database-backed API.
- Verify the product image carousel and its placement.
- Complete customer account interfaces.

## 5. Customer Accounts

Customers must be able to:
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

Customers must be able to:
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

The existing product catalogue schema references rating and review-count fields. Individual review storage still needs verification.

## 7. Inventory Management

Inventory must be managed through PostgreSQL.

Required functionality:
- Track stock quantities.
- Update stock when orders are fulfilled or cancelled.
- Record inventory adjustments.
- Maintain inventory movement history.
- Configure low-stock thresholds.
- Display low-stock and out-of-stock statuses.
- Allow authorized administrators to adjust inventory.

Existing product API code includes stock quantities, tracking settings, low-stock thresholds and computed stock statuses.

Inventory management workflows and adjustment history still need verification.

## 8. Orders and Checkout

Required functionality:
- Create customer orders.
- Store order items and prices.
- Calculate order totals.
- Track order status.
- Track payment status.
- Support order history.
- Prevent invalid stock deductions.
- Preserve order records when products are deactivated.

Order API routes exist. Full implementation and testing status require verification.

## 9. Payments — Paystack

Required functionality:
- Initialize payments.
- Verify transactions.
- Process Paystack webhooks.
- Validate payment references.
- Prevent duplicate payment processing.
- Update order payment status.
- Handle failed and pending payments.

Existing payment and webhook routes are present.

The webhook is configured to receive the raw request body before JSON parsing.

Paystack settlement bank details must be configured securely in the official Paystack dashboard when settlement setup is reached. Never store bank credentials in source code.

## 10. Admin Authentication and Permissions

There must be no public admin registration.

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

### Security requirements
- Individual admin accounts.
- Password hashing with bcrypt.
- JWT-based authentication.
- Protected admin API routes.
- Account activation/deactivation.
- Secure password recovery.
- No hardcoded credentials.
- Credentials supplied through environment variables.

### Existing implementation
- `apps/api/src/routes/adminAuth.ts`
- `apps/api/src/middleware/requireAdmin.ts`
- `apps/api/src/scripts/createOwner.ts`

Admin login route mounting and complete authentication testing remain outstanding verification items.

## 11. Admin Dashboard

The dashboard must support:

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

The dashboard interface and its full workflows remain to be implemented or verified.

## 12. Database Architecture

PostgreSQL is the primary database.

The API connects through environment variables using `apps/api/src/config/database.ts`.

The server startup check expects these seven tables:

1. categories
2. customers
3. inventory_movements
4. order_items
5. orders
6. payments
7. products

The actual database schema has not yet been inspected.

No SQL schema or migration files were found during repository inspection.

### Required database improvements
- Establish version-controlled database migrations.
- Document table relationships.
- Add appropriate indexes and constraints.
- Implement secure customer and admin authentication storage.
- Add individual product review storage.
- Ensure database setup is reproducible for every client deployment.

## 13. Security

- Hash passwords; never store plaintext passwords.
- Keep secrets in environment variables.
- Validate and sanitize API inputs.
- Use protected admin routes.
- Apply rate limiting.
- Use secure payment verification.
- Prevent unauthorized inventory and order modifications.
- Protect customer information.
- Never commit real environment files or credentials.

## 14. Client Replication Strategy

EcommerceExe is intended to be reusable for multiple businesses.

Each client receives a separate deployment with its own database, environment configuration, owner account, catalogue, domain and branding.

Client data must never be shared across separate deployments.

## 15. Development Roadmap

The following sequence guides development:

1. Establish and document the database schema and migrations.
2. Complete product database integration and catalogue seeding.
3. Complete inventory management.
4. Complete orders and Paystack integration.
5. Build the admin dashboard and management workflows.
6. Complete customer registration, authentication and password recovery.
7. Implement product reviews and ratings.
8. Complete storefront integration and responsive refinements.
9. Implement security checks and end-to-end testing.
10. Prepare reusable client deployment documentation.

## 16. Current Repository Status

### Verified
- Next.js storefront exists.
- Express API exists.
- PostgreSQL connection configuration exists.
- 204 catalogue records across 9 categories.
- Product seeding script exists.
- Product API route exists.
- Order, payment and webhook route files exist.
- Admin authentication and middleware files exist.
- Owner creation script exists.
- Cart, checkout and product page directories exist.
- Product image carousel component exists.

### Needs verification
- Actual database schema and table relationships.
- Successful catalogue import and database product count.
- Inventory adjustment workflows.
- Order lifecycle and stock deductions.
- Paystack end-to-end payment processing.
- Admin login route registration and protected access.
- Customer authentication and account workflows.
- Individual product review storage.
- Admin dashboard implementation.

### Outstanding
- Version-controlled database migrations.
- Complete admin dashboard.
- Complete customer account functionality.
- Product review system.
- Final storefront integration.
- Category navigation fixes.
- End-to-end testing.
- Client deployment documentation.

---

**Project rule:** Update this document whenever a major feature is implemented, changed or verified. Distinguish completed functionality from files that merely exist. This document must remain consistent with the actual codebase and agreed product requirements.
