import type { PoolClient } from "pg";

type GuestCustomer = {
  id: string;
};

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