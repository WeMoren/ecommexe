
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { after, test } from "node:test";
import bcrypt from "bcryptjs";
import pool from "../src/config/database.js";
import {
  createPendingCustomerRegistration,
  verifyCustomerRegistration,
} from "../src/services/customerRegistration.js";

const testPassword = "SecureTestPassword123!";

function registrationInput(email: string) {
  return {
    fullName: "Test Customer",
    email,
    phone: "08012345678",
    password: testPassword,
  };
}

async function cleanup(email: string): Promise<void> {
  await pool.query(
    `DELETE FROM customer_pending_registrations WHERE email = $1`,
    [email]
  );

  await pool.query(
    `DELETE FROM orders
     WHERE customer_id IN (
       SELECT id FROM customers WHERE LOWER(BTRIM(email)) = $1
     )`,
    [email]
  );

  await pool.query(
    `DELETE FROM customers WHERE LOWER(BTRIM(email)) = $1`,
    [email]
  );
}

after(async () => {
  await pool.end();
});

test("creates a pending registration with hashed password and verification token", async () => {
  const email = `registration-${randomUUID()}@example.com`;

  try {
    const result = await createPendingCustomerRegistration(
      registrationInput(email)
    );

    assert.equal(result.accepted, true);
    assert.ok(result.verificationToken);
    assert.match(result.verificationToken, /^[a-f0-9]{64}$/);

    const pending = await pool.query(
      `SELECT email, password_hash, verification_token_hash
       FROM customer_pending_registrations
       WHERE email = $1`,
      [email]
    );

    assert.equal(pending.rows.length, 1);
    assert.equal(pending.rows[0].email, email);
    assert.notEqual(pending.rows[0].password_hash, testPassword);
    assert.equal(
      await bcrypt.compare(testPassword, pending.rows[0].password_hash),
      true
    );

    const expectedTokenHash = createHash("sha256")
      .update(result.verificationToken!)
      .digest("hex");

    assert.equal(pending.rows[0].verification_token_hash, expectedTokenHash);
    assert.notEqual(
      pending.rows[0].verification_token_hash,
      result.verificationToken
    );
  } finally {
    await cleanup(email);
  }
});

test("verifies a new registration and consumes its token", async () => {
  const email = `new-customer-${randomUUID()}@example.com`;

  try {
    const registration = await createPendingCustomerRegistration(
      registrationInput(email)
    );

    assert.ok(registration.verificationToken);

    const customerId = await verifyCustomerRegistration(
      registration.verificationToken!
    );

    assert.ok(customerId);

    const customer = await pool.query(
      `SELECT email, email_verified_at, password_hash
       FROM customers WHERE id = $1`,
      [customerId]
    );

    assert.equal(customer.rows.length, 1);
    assert.equal(customer.rows[0].email, email);
    assert.ok(customer.rows[0].email_verified_at);
    assert.equal(
      await bcrypt.compare(testPassword, customer.rows[0].password_hash),
      true
    );

    const pending = await pool.query(
      `SELECT id FROM customer_pending_registrations WHERE email = $1`,
      [email]
    );

    assert.equal(pending.rows.length, 0);
  } finally {
    await cleanup(email);
  }
});

test("upgrades an existing guest customer without changing its identity", async () => {
  const email = `guest-${randomUUID()}@example.com`;

  try {
    const guest = await pool.query(
      `INSERT INTO customers (full_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING id`,
      ["Original Guest", email, "08011112222"]
    );

    const originalCustomerId = guest.rows[0].id;

    const order = await pool.query<{ id: string }>(
    `INSERT INTO orders (
        customer_id, order_number, total_amount, delivery_address
    )
    VALUES ($1, $2, $3, $4)
    RETURNING id`,
    [
        originalCustomerId,
        `REG-${randomUUID()}`,
        3000,
        "Test delivery address",
    ]
    );

const originalOrderId = order.rows[0].id;

    const registration = await createPendingCustomerRegistration(
      registrationInput(email)
    );

    assert.equal(registration.accepted, true);
    assert.ok(registration.verificationToken);

    const verifiedCustomerId = await verifyCustomerRegistration(
      registration.verificationToken!
    );

    assert.equal(verifiedCustomerId, originalCustomerId);

    const customer = await pool.query(
      `SELECT id, email_verified_at, password_hash
       FROM customers WHERE email = $1`,
      [email]
    );

    assert.equal(customer.rows.length, 1);
    assert.equal(customer.rows[0].id, originalCustomerId);
    const historicalOrder = await pool.query(
    `SELECT customer_id FROM orders WHERE id = $1`,
    [originalOrderId]
    );

assert.equal(historicalOrder.rows.length, 1);
assert.equal(historicalOrder.rows[0].customer_id, originalCustomerId);

    assert.ok(customer.rows[0].email_verified_at);
    assert.equal(
      await bcrypt.compare(testPassword, customer.rows[0].password_hash),
      true
    );
  } finally {
    await cleanup(email);
  }
});

test("rejects an expired verification token and removes its pending registration", async () => {
  const email = `expired-${randomUUID()}@example.com`;

  try {
    const registration = await createPendingCustomerRegistration(
      registrationInput(email)
    );

    assert.ok(registration.verificationToken);

    await pool.query(
    `UPDATE customer_pending_registrations
    SET created_at = NOW() - INTERVAL '2 days',
       expires_at = NOW() - INTERVAL '1 day'
   WHERE email = $1`,
  [email]
);
    const result = await verifyCustomerRegistration(
      registration.verificationToken!
    );

    assert.equal(result, null);

    const pending = await pool.query(
      `SELECT id FROM customer_pending_registrations WHERE email = $1`,
      [email]
    );

    assert.equal(pending.rows.length, 0);
  } finally {
    await cleanup(email);
  }
});

test("rejects invalid and already-consumed verification tokens", async () => {
  const email = `single-use-${randomUUID()}@example.com`;

  try {
    assert.equal(await verifyCustomerRegistration("invalid-token"), null);

    const registration = await createPendingCustomerRegistration(
      registrationInput(email)
    );

    assert.ok(registration.verificationToken);

    const firstVerification = await verifyCustomerRegistration(
      registration.verificationToken!
    );

    assert.ok(firstVerification);

    const secondVerification = await verifyCustomerRegistration(
      registration.verificationToken!
    );

    assert.equal(secondVerification, null);
  } finally {
    await cleanup(email);
  }
});

test("does not issue a registration token for an existing authenticated customer", async () => {
  const email = `existing-account-${randomUUID()}@example.com`;

  try {
    const passwordHash = await bcrypt.hash(testPassword, 12);

    await pool.query(
      `INSERT INTO customers (
         full_name, email, phone, password_hash, email_verified_at
       )
       VALUES ($1, $2, $3, $4, NOW())`,
      ["Existing Customer", email, "08012345678", passwordHash]
    );

    const result = await createPendingCustomerRegistration(
      registrationInput(email)
    );

    assert.deepEqual(result, {
      accepted: true,
      verificationToken: null,
    });

    const pending = await pool.query(
      `SELECT id FROM customer_pending_registrations WHERE email = $1`,
      [email]
    );

    assert.equal(pending.rows.length, 0);
  } finally {
    await cleanup(email);
  }
});

test("rejects registration details outside customer column limits", async () => {
  const email = `invalid-details-${randomUUID()}@example.com`;

  await assert.rejects(
    createPendingCustomerRegistration({
      ...registrationInput(email),
      fullName: "N".repeat(151),
    }),
    /INVALID_REGISTRATION_DETAILS/
  );

  await assert.rejects(
    createPendingCustomerRegistration({
      ...registrationInput(email),
      phone: "1".repeat(31),
    }),
    /INVALID_REGISTRATION_DETAILS/
  );

  await assert.rejects(
    createPendingCustomerRegistration({
      ...registrationInput(email),
      password: "short",
    }),
    /INVALID_PASSWORD/
  );

  await assert.rejects(
    createPendingCustomerRegistration({
      ...registrationInput(email),
      password: "é".repeat(37),
    }),
    /INVALID_PASSWORD/
  );
});
