
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import pool from "../config/database.js";

const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_BYTES = 72;
const PASSWORD_HASH_ROUNDS = 12;
const VERIFICATION_TOKEN_TTL_HOURS = 24;

type RegistrationInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

type PendingRegistration = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  password_hash: string;
  expires_at: Date;
};

type Customer = {
  id: string;
};

export type RegistrationResult = {
  accepted: boolean;
  verificationToken: string | null;
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validateRegistration(input: RegistrationInput): void {
  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();

  if (
    !fullName ||
    fullName.length > 150 ||
    !phone ||
    phone.length > 30 ||
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("INVALID_REGISTRATION_DETAILS");
  }

  if (
    input.password.length < PASSWORD_MIN_LENGTH ||
    Buffer.byteLength(input.password, "utf8") > PASSWORD_MAX_BYTES
  ) {
    throw new Error("INVALID_PASSWORD");
  }
}

function hashVerificationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createPendingCustomerRegistration(
  input: RegistrationInput
): Promise<RegistrationResult> {
  validateRegistration(input);

  const email = normalizeEmail(input.email);
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();

  const existingCustomer = await pool.query(
  `SELECT password_hash, google_subject, email_verified_at
   FROM customers
   WHERE LOWER(BTRIM(email)) = $1
   LIMIT 1`,
  [email]
);

const existingAccount = existingCustomer.rows[0];

if (
  existingAccount &&
  (
    existingAccount.password_hash !== null ||
    existingAccount.google_subject !== null ||
    existingAccount.email_verified_at !== null
  )
) {
  return {
    accepted: true,
    verificationToken: null,
  };
}
  const passwordHash = await bcrypt.hash(
    input.password,
    PASSWORD_HASH_ROUNDS
  );

  const verificationToken = randomBytes(32).toString("hex");
  const verificationTokenHash =
    hashVerificationToken(verificationToken);

  await pool.query(
    `INSERT INTO customer_pending_registrations (
       full_name,
       email,
       phone,
       password_hash,
       verification_token_hash,
       expires_at
     )
     VALUES (
       $1, $2, $3, $4, $5,
       NOW() + ($6 * INTERVAL '1 hour')
     )
     ON CONFLICT (email)
     DO UPDATE SET
       full_name = EXCLUDED.full_name,
       phone = EXCLUDED.phone,
       password_hash = EXCLUDED.password_hash,
       verification_token_hash = EXCLUDED.verification_token_hash,
       expires_at = EXCLUDED.expires_at,
       updated_at = NOW()`,
    [
      fullName,
      email,
      phone,
      passwordHash,
      verificationTokenHash,
      VERIFICATION_TOKEN_TTL_HOURS,
    ]
  );

  return {
    accepted: true,
    verificationToken,
  };
}

export async function verifyCustomerRegistration(
  verificationToken: string
): Promise<string | null> {
  if (!/^[a-f0-9]{64}$/.test(verificationToken)) {
    return null;
  }

  const tokenHash = hashVerificationToken(verificationToken);
  const client: PoolClient = await pool.connect();

  try {
    await client.query("BEGIN");

    const pendingResult =
      await client.query<PendingRegistration>(
        `SELECT
           id,
           full_name,
           email,
           phone,
           password_hash,
           expires_at
         FROM customer_pending_registrations
         WHERE verification_token_hash = $1
         FOR UPDATE`,
        [tokenHash]
      );

    if (pendingResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const pending = pendingResult.rows[0];

    if (new Date(pending.expires_at).getTime() <= Date.now()) {
      await client.query(
        `DELETE FROM customer_pending_registrations
         WHERE id = $1`,
        [pending.id]
      );

      await client.query("COMMIT");
      return null;
    }

    const existingCustomer =
      await client.query<Customer>(
        `SELECT id
         FROM customers
         WHERE LOWER(BTRIM(email)) = $1
         FOR UPDATE`,
        [pending.email]
      );

    let customerId: string;

    if (existingCustomer.rows.length > 0) {
      const updated = await client.query<Customer>(
        `UPDATE customers
         SET full_name = $1,
             phone = $2,
             password_hash = $3,
             email_verified_at = NOW(),
             updated_at = NOW()
         WHERE id = $4
           AND password_hash IS NULL
           AND google_subject IS NULL
           AND email_verified_at IS NULL
         RETURNING id`,
        [
          pending.full_name,
          pending.phone,
          pending.password_hash,
          existingCustomer.rows[0].id,
        ]
      );

      if (updated.rows.length === 0) {
        await client.query("ROLLBACK");
        return null;
      }

      customerId = updated.rows[0].id;
    } else {
      const created = await client.query<Customer>(
        `INSERT INTO customers (
           full_name,
           email,
           phone,
           password_hash,
           email_verified_at
         )
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING id`,
        [
          pending.full_name,
          pending.email,
          pending.phone,
          pending.password_hash,
        ]
      );

      customerId = created.rows[0].id;
    }

    await client.query(
      `DELETE FROM customer_pending_registrations
       WHERE id = $1`,
      [pending.id]
    );

    await client.query("COMMIT");

    return customerId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
