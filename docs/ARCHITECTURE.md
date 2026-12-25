# EcommerceExe Architecture

## 1. Overview

EcommerceExe is a full-stack e-commerce application organized as an npm monorepo.

It separates the customer-facing storefront from the backend API while using PostgreSQL as the central data store.

## 2. Application Components

### Storefront — apps/web

The storefront is built with Next.js, React and TypeScript.

Its responsibilities include:

- Displaying the homepage and product catalogue.
- Showing product details.
- Managing the shopping cart.
- Collecting customer and delivery information.
- Initiating the checkout experience.
- Displaying payment verification results.

### Backend API — apps/api

The backend uses Node.js, Express and TypeScript.

Its responsibilities include:

- Serving product information.
- Validating checkout requests.
- Managing customers and orders.
- Calculating order totals using server-side product prices.
- Reserving and consuming inventory.
- Initializing and verifying Paystack payments.
- Processing payment webhooks.

### Database — PostgreSQL

PostgreSQL stores the application's persistent data, including:

- Products and categories.
- Customers.
- Orders and order items.
- Payments.
- Inventory movements and reservations.
- Administrative users.

Database schema changes are managed through numbered SQL migrations.

## 3. High-Level Request Flow

1. A customer visits the Next.js storefront.
2. The storefront requests product information from the Express API.
3. The customer adds products to the cart.
4. The customer submits checkout information.
5. The API validates the request and calculates prices.
6. The API creates the order and reserves available inventory.
7. The API initializes a Paystack transaction.
8. Paystack processes the payment.
9. The backend verifies payment status or processes a verified webhook.
10. Confirmed successful payments cause inventory to be consumed and the order to be marked as paid.

## 4. API Routes

The current API exposes the following routes:

- GET /api/health
- GET /api/products
- GET /api/products/:id
- POST /api/orders
- GET /api/payments/verify
- POST /api/payments/webhook

Administrative authentication code exists, but its login route is not currently mounted in the API server.

## 5. Inventory Architecture

Inventory operations are handled by the backend inventory service.

The service supports:

- Reserving available stock for orders.
- Tracking reserved quantities separately from physical stock.
- Consuming reservations after confirmed payment.
- Releasing reservations after confirmed payment failure or abandonment.
- Recording inventory movements.
- Protecting against duplicate inventory consumption.

Reservations have a 30-minute expiry period. Expiry alone must not be treated as proof that payment has failed.

## 6. Payment Architecture

Paystack handles payment processing.

The backend is responsible for:

- Initializing payment transactions.
- Verifying payment references.
- Validating payment amounts and currencies.
- Verifying webhook signatures.
- Preventing duplicate successful payment processing.

The Paystack secret key must remain on the backend.

## 7. Security Architecture

The API uses:

- Helmet for HTTP security headers.
- CORS for cross-origin request control.
- Express rate limiting.
- JWT and bcrypt-based authentication components.
- Server-side checkout validation.
- Paystack webhook signature verification.

## 8. Future Architecture Work

Planned extensions include:

- Administrative dashboard.
- Product and category administration.
- Customer account management.
- Order and payment administration.
- Stock management interface.
- Product reviews.
- Additional automated and end-to-end testing.

These features should be integrated without bypassing the existing backend validation, payment verification or inventory services.
