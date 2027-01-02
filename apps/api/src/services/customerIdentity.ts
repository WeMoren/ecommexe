
import type { PoolClient } from "pg";
import pool from "../config/database.js";

type GuestCustomer = {
  id: string;
};

export type GoogleIdentityInput = {
  googleSubject: string;
  email: string;
  fullName: string;
  phone?: string;
};

export type GoogleIdentityResult =
  | { status: "created"; customerId: string }
  | { status: "existing"; customerId: string }
  | { status: "upgraded"; customerId: string }
  | { status: "account_conflict" };

export async function resolveGuestCustomer(
  client: PoolClient,
  fullName: string,
  email: string,
  phone: string
): Promise<string | null> {
  const result = await client.query<GuestCustomer>(
    `INSERT INTO customers (full_name, email, phone)
     VALUES ($1, $2, $3)
     ON CONFLICT ((LOWER(BTRIM(email))))
     DO UPDATE SET updated_at = NOW()
     WHERE customers.password_hash IS NULL
       AND customers.google_subject IS NULL
       AND customers.email_verified_at IS NULL
     RETURNING id`,
    [fullName, email, phone]
  );

  return result.rows[0]?.id ?? null;
}

type GoogleCustomer = {
  id: string;
  email: string;
  password_hash: string | null;
  google_subject: string | null;
  email_verified_at: Date | null;
};

export async function resolveGoogleCustomer(
  input: GoogleIdentityInput
): Promise<GoogleIdentityResult> {
  const googleSubject = input.googleSubject.trim();
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const phone = input.phone?.trim() ?? '';

  if (
    !googleSubject ||
    googleSubject.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255 ||
    !fullName ||
    fullName.length > 150

  ) {
    throw new Error("INVALID_GOOGLE_CUSTOMER_DETAILS");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock both identity keys in a consistent order to protect
    // concurrent Google sign-ins and customer registrations.
    const lockKeys = [
      `customer-email:${email}`,
      `customer-google:${googleSubject}`,
    ].sort();

    for (const lockKey of lockKeys) {
      await client.query(
        `SELECT pg_advisory_xact_lock(
           hashtextextended($1, 0)
         )`,
        [lockKey]
      );
    }

    const googleResult = await client.query<GoogleCustomer>(
      `SELECT
         id,
         email,
         password_hash,
         google_subject,
         email_verified_at
       FROM customers
       WHERE google_subject = $1
       FOR UPDATE`,
      [googleSubject]
    );

    if (googleResult.rows.length > 0) {
      const customer = googleResult.rows[0];

      if (customer.email.trim().toLowerCase() !== email) {
        await client.query("ROLLBACK");
        return { status: "account_conflict" };
      }

      await client.query("COMMIT");

      return {
        status: "existing",
        customerId: String(customer.id),
      };
    }

    const emailResult = await client.query<GoogleCustomer>(
      `SELECT
         id,
         email,
         password_hash,
         google_subject,
         email_verified_at
       FROM customers
       WHERE LOWER(BTRIM(email)) = $1
       FOR UPDATE`,
      [email]
    );

    if (emailResult.rows.length > 0) {
      const customer = emailResult.rows[0];

      // Only an untouched guest identity can be upgraded.
      // Preserve its existing name, phone number and order history.
      if (
        customer.password_hash !== null ||
        customer.google_subject !== null ||
        customer.email_verified_at !== null
      ) {
        await client.query("ROLLBACK");
        return { status: "account_conflict" };
      }

      const upgraded = await client.query<GuestCustomer>(
        `UPDATE customers
         SET google_subject = $1,
             email_verified_at = NOW(),
             updated_at = NOW()
         WHERE id = $2
           AND password_hash IS NULL
           AND google_subject IS NULL
           AND email_verified_at IS NULL
         RETURNING id`,
        [googleSubject, customer.id]
      );

      if (upgraded.rows.length === 0) {
        await client.query("ROLLBACK");
        return { status: "account_conflict" };
      }

      await client.query("COMMIT");

      return {
        status: "upgraded",
        customerId: String(upgraded.rows[0].id),
      };
    }

        if (!phone || phone.length > 30) {
          await client.query("ROLLBACK");
          throw new Error("GOOGLE_PHONE_REQUIRED");
    }

    const created = await client.query<GuestCustomer>(
      `INSERT INTO customers (
        full_name,
        email,
        phone,
        google_subject,
        email_verified_at
      )
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING id`,
      [fullName, email, phone, googleSubject]
    );

    await client.query("COMMIT");

    return {
      status: "created",
      customerId: String(created.rows[0].id),
    };
  } catch (error) {
    await client.query("ROLLBACK");

    // Unique-index conflicts are treated as identity conflicts,
    // never as permission to attach one identity to another.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return { status: "account_conflict" };
    }

    throw error;
  } finally {
    client.release();
  }
}
