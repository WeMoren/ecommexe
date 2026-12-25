# EcommerceExe API Documentation

## 1. Overview

The EcommerceExe backend API is built with Express 5 and TypeScript.

It provides product catalogue access, order creation, checkout initialization, payment verification and Paystack webhook processing.

The API runs on port 5000 by default.

## 2. Base URL

Local development:

`http://localhost:5000`

All application endpoints are prefixed with `/api`.

## 3. Available Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks API and database availability. |
| GET | `/api/products` | Retrieves the product catalogue. |
| GET | `/api/products/:id` | Retrieves an individual product. |
| POST | `/api/orders` | Creates an order and initializes payment. |
| GET | `/api/payments/verify` | Verifies a Paystack transaction. |
| POST | `/api/payments/webhook` | Processes Paystack webhook events. |

## 4. Health Check

### GET `/api/health`

Checks whether the API is running and its database connection is available.

Example:

```http
GET /api/health
```

The API also checks for the presence of its required core database tables during startup.

## 5. Products

### GET `/api/products`

Retrieves products from the PostgreSQL-backed catalogue.

### GET `/api/products/:id`

Retrieves a product using its identifier.

Product information is served by the backend rather than being maintained as a hardcoded frontend catalogue.

## 6. Orders and Checkout

### POST `/api/orders`

Creates a customer order, reserves inventory and initializes a Paystack test transaction.

#### Required request header

`Idempotency-Key`

The value must be a valid UUID. It helps protect order creation against duplicate submissions.

#### Request body

The request must contain:

- `customer`
- `delivery`
- `items`

The customer object includes:

- `fullName`
- `email`
- `phone`

The delivery object includes:

- `street`
- `city`
- `state`
- `instructions`

The items property must be an array containing between 1 and 50 items.

Product identifiers must be unique within the submitted order.

#### Important checkout rules

- Customer and delivery information are validated by the backend.
- Product prices are retrieved and calculated server-side.
- The backend does not trust client-submitted prices.
- Inventory availability is checked before reservations are created.
- Inventory reservation and order operations use database transactions.
- A Paystack test secret key is required to initialize checkout.
- The checkout endpoint currently accepts test-mode Paystack secret keys beginning with `sk_test_`.

If test payment configuration is unavailable, checkout cannot initialize a payment.

## 7. Payment Verification

### GET `/api/payments/verify`

Verifies a transaction with Paystack.

#### Query parameter

`reference`

The transaction reference must follow the application's expected `EXE-PAY-` reference format.

Example:

```http
GET /api/payments/verify?reference=EXE-PAY-EXAMPLE
```

The backend:

1. Validates the transaction reference.
2. Checks existing payment records.
3. Requests transaction verification from Paystack.
4. Validates the returned reference.
5. Validates the payment amount and currency.
6. Processes the verified payment status.
7. Updates the order and inventory where appropriate.

Already successful payments are handled idempotently to prevent duplicate processing.

## 8. Paystack Webhooks

### POST `/api/payments/webhook`

Receives payment event notifications from Paystack.

The webhook handler verifies the request signature using `PAYSTACK_WEBHOOK_SECRET`.

The API preserves the raw request body for signature verification before applying normal JSON request parsing.

This middleware ordering is important and must be preserved.

For a confirmed successful payment, the backend consumes the associated inventory reservation and updates the order.

Duplicate successful webhook events are handled idempotently.

## 9. Request Security

The API includes:

- Helmet security headers.
- CORS configuration.
- Request rate limiting.
- Checkout validation.
- Idempotency protection for order creation.
- Payment reference validation.
- Webhook signature verification.

The API also applies a request body size limit to normal JSON requests.

## 10. Environment Variables

The API uses environment variables for its runtime configuration.

| Variable | Purpose |
|---|---|
| PORT | API server port. |
| WEB_ORIGIN | Permitted frontend origin. |
| DB_HOST | PostgreSQL hostname. |
| DB_PORT | PostgreSQL port. |
| DB_NAME | PostgreSQL database name. |
| DB_USER | PostgreSQL username. |
| DB_PASSWORD | PostgreSQL password. |
| JWT_SECRET | Secret used for JWT signing. |
| PAYSTACK_SECRET_KEY | Server-side Paystack secret key. |
| PAYSTACK_WEBHOOK_SECRET | Paystack webhook verification secret. |

Never expose server-side secrets to the frontend.

## 11. Administrative Authentication

Administrative authentication logic exists in the backend source code.

However, the administrative login router is not currently mounted in the main API server.

Consequently, the administrative login endpoint is not part of the currently exposed API.

It must not be treated as an available public endpoint until it is properly integrated and tested.

## 12. Error Handling

The API validates incoming requests and rejects invalid checkout information, malformed identifiers and invalid payment references.

Clients should handle unsuccessful HTTP responses and display appropriate feedback without assuming that an order or payment succeeded.

Payment success must be determined by backend verification, not by frontend redirects alone.
