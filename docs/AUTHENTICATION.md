# EcommerceExe Authentication

## 1. Overview

EcommerceExe includes backend components for administrative authentication.

The current implementation uses JSON Web Tokens (JWT) for authentication and bcryptjs for password hashing.

Administrative authentication is separate from customer checkout and order creation.

## 2. Current Implementation Status

The backend contains:

- Administrative login logic.
- Password verification using bcryptjs.
- JWT generation.
- An administrative authentication middleware.
- An owner account creation script.
- An administrative users database table.

**Important:** The administrative authentication router is not currently mounted in the main Express API server.

Therefore, the login endpoint is not currently accessible through the running API.

The authentication components must be integrated and tested before the administrative login feature can be considered operational.

## 3. Administrative Users

Administrative accounts are stored in the `admin_users` PostgreSQL table.

The owner creation script is located at:

`apps/api/src/scripts/createOwner.ts`

The script uses these environment variables:

| Variable | Purpose |
|---|---|
| OWNER_NAME | Name of the owner account. |
| OWNER_EMAIL | Email address of the owner account. |
| OWNER_PASSWORD | Initial owner password. |

The script validates the supplied account information before creating an account.

Password requirements include:

- Minimum length of 12 characters.
- Maximum length of 128 characters.

Passwords are hashed using bcryptjs with a cost factor of 12.

The implementation supports a single super administrator and prevents duplicate email addresses.

## 4. Password Security

Plain-text passwords must never be stored in the database.

The authentication implementation uses bcryptjs to:

- Hash passwords before storage.
- Compare login passwords against stored password hashes.

Password hashes must never be returned in API responses or exposed to frontend code.

## 5. JSON Web Tokens

The backend uses JWT for authentication.

The signing secret is supplied through:

`JWT_SECRET`

Tokens currently have an eight-hour expiration period.

The JWT secret must:

- Be configured securely in the API environment.
- Remain private to the backend.
- Never be exposed through public frontend environment variables.
- Be sufficiently strong and unpredictable.

## 6. Authentication Middleware

The administrative authentication middleware is located at:

`apps/api/src/middleware/requireAdmin.ts`

It is intended to protect administrative API routes by validating the supplied authentication token.

Administrative routes should use this middleware before allowing access to protected operations.

## 7. Security Considerations

- Never store plain-text passwords.
- Never expose JWT signing secrets.
- Use HTTPS in production.
- Validate authentication tokens on protected server routes.
- Avoid revealing whether an email address or password was incorrect during login.
- Restrict administrative privileges according to user roles.
- Protect administrative endpoints with authentication and authorization checks.

## 8. Future Work

Authentication-related work still required includes:

- Mounting the administrative authentication router.
- Implementing and testing protected administrative endpoints.
- Integrating login with the administrative frontend.
- Implementing session handling and logout.
- Reviewing token storage and refresh strategy.
- Adding role-based authorization to administrative operations.
- Adding automated authentication tests.

Customer registration, customer login and customer account management are also planned features and should be implemented separately from administrative authentication.
