# EcommerceExe Payment Documentation

## 1. Overview

EcommerceExe integrates Paystack for online payment processing.

The backend handles transaction initialization, payment verification and webhook processing.

Payment operations are implemented in the Express API under:

`apps/api/src/routes/`

## 2. Payment Configuration

The API uses the following environment variables:

| Variable | Purpose |
|---|---|
| PAYSTACK_SECRET_KEY | Authenticates server-side Paystack API requests. |
| PAYSTACK_WEBHOOK_SECRET | Used to verify Paystack webhook signatures. |

These credentials must remain private and must never be exposed in frontend code.

## 3. Checkout and Transaction Initialization

Payment initialization happens during order creation.

Endpoint:

`POST /api/orders`

The backend:

1. Validates customer and delivery information.
2. Validates the submitted product items.
3. Retrieves product prices from the database.
4. Calculates the order total server-side.
5. Creates the order and reserves available inventory.
6. Initializes a Paystack transaction.
7. Returns the checkout information to the storefront.

The current implementation requires a Paystack test secret key beginning with `sk_test_`.

Live payment processing is not yet enabled by the current checkout configuration.

## 4. Payment Verification

Endpoint:

`GET /api/payments/verify`

The verification process uses the Paystack transaction reference.

The backend contacts Paystack to verify the transaction rather than trusting the payment status reported by the browser.

Verification includes:

- Transaction reference validation.
- Payment amount validation.
- Currency validation.
- Transaction status handling.
- Existing payment record checks.

The application recognizes payment statuses including:

- Pending
- Ongoing
- Abandoned
- Failed
- Successful

Already successful transactions are handled idempotently to prevent duplicate processing.

## 5. Paystack Webhooks

Endpoint:

`POST /api/payments/webhook`

Paystack webhooks allow the backend to receive transaction event notifications.

The webhook implementation:

1. Receives the original request body.
2. Verifies the webhook signature using the configured secret.
3. Processes the payment event.
4. Checks the associated transaction and order.
5. Updates payment and order records where appropriate.
6. Synchronizes inventory after confirmed successful payment.

### Raw request body requirement

The webhook route uses raw request-body parsing before the general JSON middleware.

This is necessary for correct signature verification.

The webhook middleware order in `apps/api/src/server.ts` must be preserved when modifying the API server.

## 6. Inventory Synchronization

Payment confirmation is connected to the inventory reservation service.

When payment is confirmed:

- The corresponding inventory reservation is consumed.
- Physical product stock is reduced.
- Inventory movement records are created.
- The reservation is marked as consumed.
- The order is updated to its paid state.

The process is designed to prevent duplicate inventory deductions when the same successful payment event is processed more than once.

## 7. Failed and Abandoned Payments

When a payment is confirmed as failed or abandoned, the associated inventory reservation can be released.

A reservation's 30-minute expiry period does not independently prove that payment failed.

The application must verify payment status before releasing inventory to avoid making stock available while a payment is still being processed.

## 8. Idempotency and Transaction Safety

Payment processing must tolerate repeated verification requests and duplicate webhook events.

The backend uses existing payment records and inventory reservation state to prevent duplicate successful payment processing.

Database transactions help maintain consistency between orders, payments and inventory operations.

## 9. Security Requirements

- Keep Paystack secret keys on the backend.
- Never trust payment success reported only by the frontend.
- Verify transactions directly with Paystack.
- Validate payment amounts and currencies.
- Verify webhook signatures.
- Preserve the raw webhook request body.
- Prevent duplicate payment processing.
- Do not release reserved stock based only on elapsed time.

## 10. Future Payment Work

Planned improvements include:

- Production Paystack configuration.
- Production webhook setup and testing.
- End-to-end payment testing.
- Payment administration in the future administrative dashboard.
- Improved handling and reconciliation of uncertain transaction states.
- Production monitoring and payment failure reporting.

Live payment activation should only happen after the production credentials, webhook configuration and end-to-end payment flow have been properly tested.
