# EcommExe

EcommExe is a reusable e-commerce application designed to provide businesses with an online storefront, product catalogue, shopping cart, checkout, payment processing and inventory management.

The project is structured as a monorepo containing a Next.js storefront and an Express API backed by PostgreSQL.

## Project status

The storefront, product API, checkout, Paystack test-payment flow and core inventory reservation workflows have been implemented.

The administrative dashboard, customer account experience, product reviews and other planned features are still under development.

See [PROJECTSTATE.md](./PROJECTSTATE.md) for the current implementation status and development roadmap.

## Technology stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- CSS
- Lucide React

### Backend
- Node.js
- Express 5
- TypeScript
- PostgreSQL
- JSON Web Tokens
- bcryptjs

### Payments
- Paystack integration
- Payment verification
- Paystack webhook processing

## Repository structure

```text
commerce-exe/
├── apps/
│   ├── web/                    # Next.js storefront
│   │   ├── public/
│   │   └── src/
│   └── api/                    # Express API
│       ├── database/
│       │   └── migrations/
│       ├── src/
│       │   ├── config/
│       │   ├── data/
│       │   ├── middleware/
│       │   ├── routes/
│       │   ├── scripts/
│       │   └── services/
│       └── tests/
├── database-schema.sql
├── docs/
├── PROJECTSTATE.md
└── package.json
```
