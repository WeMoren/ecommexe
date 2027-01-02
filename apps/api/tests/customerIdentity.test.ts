import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import {
   resolveGuestCustomer,
   resolveGoogleCustomer,
   } from "../src/services/customerIdentity.js";

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

after(async () => {
  await pool.end();
});

async function createCustomer(
  email: string,
  identity: {
    passwordHash?: string | null;
    googleSubject?: string | null;
    emailVerifiedAt?: Date | null;
  } = {}
) {
  const result = await pool.query<{ id: string }>(
    `INSERT INTO customers (
       full_name, email, phone,
       password_hash, google_subject, email_verified_at
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      "Customer Identity Test",
      email,
      "08000000000",
      identity.passwordHash ?? null,
      identity.googleSubject ?? null,
      identity.emailVerifiedAt ?? null,
    ]
  );

  return result.rows[0].id;
}

test("creates a new guest customer", async () => {
  const email = `${randomUUID()}@example.test`;

  try {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const customerId = await resolveGuestCustomer(
        client,
        "Guest Customer",
        email,
        "08000000000"
      );

      assert.ok(customerId);

      const result = await client.query(
        "SELECT full_name, email, phone FROM customers WHERE id = $1",
        [customerId]
      );

      assert.equal(result.rows.length, 1);
      assert.equal(result.rows[0].email, email);
      assert.equal(result.rows[0].full_name, "Guest Customer");

      await client.query("ROLLBACK");
    } finally {
      client.release();
    }
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("reuses an existing guest customer identity", async () => {
  const email = `${randomUUID()}@example.test`;
  const existingId = await createCustomer(email);

  try {
    const client = await pool.connect();

    try {
      const resolvedId = await resolveGuestCustomer(
        client,
        "Returning Guest",
        email,
        "08000000000"
      );

      assert.equal(resolvedId, existingId);

      const result = await client.query(
        "SELECT COUNT(*)::INTEGER AS count FROM customers WHERE email = $1",
        [email]
      );

      assert.equal(result.rows[0].count, 1);
    } finally {
      client.release();
    }
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("does not attach guest checkout to a password-registered account", async () => {
  const email = `${randomUUID()}@example.test`;
  const existingId = await createCustomer(email, {
    passwordHash: "test-password-hash",
  });

  try {
    const client = await pool.connect();

    try {
      const resolvedId = await resolveGuestCustomer(
        client,
        "Different Guest",
        email,
        "08111111111"
      );

      assert.equal(resolvedId, null);

      const result = await client.query(
        "SELECT id, full_name, phone, password_hash FROM customers WHERE email = $1",
        [email]
      );

      assert.equal(result.rows.length, 1);
      assert.equal(result.rows[0].id, existingId);
      assert.equal(result.rows[0].full_name, "Customer Identity Test");
      assert.equal(result.rows[0].phone, "08000000000");
      assert.equal(result.rows[0].password_hash, "test-password-hash");
    } finally {
      client.release();
    }
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("does not attach guest checkout to a Google-linked account", async () => {
  const email = `${randomUUID()}@example.test`;

  await createCustomer(email, {
    googleSubject: `google-${randomUUID()}`,
  });

  try {
    const client = await pool.connect();

    try {
      const resolvedId = await resolveGuestCustomer(
        client,
        "Guest Customer",
        email,
        "08000000000"
      );

      assert.equal(resolvedId, null);
    } finally {
      client.release();
    }
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("does not attach guest checkout to an email-verified account", async () => {
  const email = `${randomUUID()}@example.test`;

  await createCustomer(email, {
    emailVerifiedAt: new Date(),
  });

  try {
    const client = await pool.connect();

    try {
      const resolvedId = await resolveGuestCustomer(
        client,
        "Guest Customer",
        email,
        "08000000000"
      );

      assert.equal(resolvedId, null);
    } finally {
      client.release();
    }
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("concurrent guest requests resolve to the same customer identity", async () => {
  const email = `${randomUUID()}@example.test`;

  const firstClient = await pool.connect();
  const secondClient = await pool.connect();

  try {
    const [firstId, secondId] = await Promise.all([
      resolveGuestCustomer(
        firstClient,
        "First Guest Request",
        email,
        "08000000000"
      ),
      resolveGuestCustomer(
        secondClient,
        "Second Guest Request",
        email,
        "08000000000"
      ),
    ]);

    assert.ok(firstId);
    assert.equal(secondId, firstId);

    const result = await pool.query(
      "SELECT COUNT(*)::INTEGER AS count FROM customers WHERE email = $1",
      [email]
    );

    assert.equal(result.rows[0].count, 1);
  } finally {
    firstClient.release();
    secondClient.release();
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});


test("creates a new Google customer with a verified email", async () => {
  const email = `${randomUUID()}@example.test`;
  const googleSubject = `google-${randomUUID()}`;

  try {
    const result = await resolveGoogleCustomer({
      googleSubject,
      email,
      fullName: "Google Customer",
      phone: "08000000000",
    });

    assert.equal(result.status, "created");

    if (result.status !== "created") return;

    const customer = await pool.query(
      `SELECT email, phone, google_subject, email_verified_at
       FROM customers WHERE id = $1`,
      [result.customerId]
    );

    assert.equal(customer.rows[0].email, email);
    assert.equal(customer.rows[0].phone, "08000000000");
    assert.equal(customer.rows[0].google_subject, googleSubject);
    assert.ok(customer.rows[0].email_verified_at);
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("existing Google customers can sign in without providing a phone", async () => {
  const email = `${randomUUID()}@example.test`;
  const googleSubject = `google-${randomUUID()}`;
  const existingId = await createCustomer(email, {
    googleSubject,
    emailVerifiedAt: new Date(),
  });

  try {
    const result = await resolveGoogleCustomer({
      googleSubject,
      email,
      fullName: "Google Customer",
    });

    assert.deepEqual(result, {
      status: "existing",
      customerId: existingId,
    });
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("upgrades an existing guest without changing their identity or phone", async () => {
  const email = `${randomUUID()}@example.test`;
  const googleSubject = `google-${randomUUID()}`;
  const existingId = await createCustomer(email);

  try {
    const result = await resolveGoogleCustomer({
      googleSubject,
      email,
      fullName: "Google Customer",
    });

    assert.deepEqual(result, {
      status: "upgraded",
      customerId: existingId,
    });

    const customer = await pool.query(
      `SELECT full_name, phone, google_subject, email_verified_at
       FROM customers WHERE id = $1`,
      [existingId]
    );

    assert.equal(customer.rows[0].full_name, "Customer Identity Test");
    assert.equal(customer.rows[0].phone, "08000000000");
    assert.equal(customer.rows[0].google_subject, googleSubject);
    assert.ok(customer.rows[0].email_verified_at);
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("requires a phone number when creating a new Google customer", async () => {
  const email = `${randomUUID()}@example.test`;

  try {
    await assert.rejects(
      resolveGoogleCustomer({
        googleSubject: `google-${randomUUID()}`,
        email,
        fullName: "Google Customer",
      }),
      { message: "GOOGLE_PHONE_REQUIRED" }
    );

    const result = await pool.query(
      "SELECT id FROM customers WHERE email = $1",
      [email]
    );

    assert.equal(result.rows.length, 0);
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("does not link a Google identity to an existing password account", async () => {
  const email = `${randomUUID()}@example.test`;
  await createCustomer(email, {
    passwordHash: "test-password-hash",
  });

  try {
    const result = await resolveGoogleCustomer({
      googleSubject: `google-${randomUUID()}`,
      email,
      fullName: "Google Customer",
    });

    assert.deepEqual(result, { status: "account_conflict" });
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});

test("rejects a Google identity whose email does not match its linked account", async () => {
  const email = `${randomUUID()}@example.test`;
  const googleSubject = `google-${randomUUID()}`;
  await createCustomer(email, {
    googleSubject,
    emailVerifiedAt: new Date(),
  });

  try {
    const result = await resolveGoogleCustomer({
      googleSubject,
      email: `${randomUUID()}@example.test`,
      fullName: "Different Customer",
    });

    assert.deepEqual(result, { status: "account_conflict" });
  } finally {
    await pool.query("DELETE FROM customers WHERE email = $1", [email]);
  }
});
