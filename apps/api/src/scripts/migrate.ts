import "dotenv/config";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import pool from "../config/database.js";

const migrationsDir = path.resolve("database/migrations");

const requiredTables = [
  "admin_users",
  "categories",
  "customers",
  "inventory_movements",
  "order_items",
  "orders",
  "payments",
  "products",
];

async function getMigrations() {
  const { readdir } = await import("node:fs/promises");
  const files = (await readdir(migrationsDir))
    .filter((file) => /^\d+_.+\.sql$/.test(file))
    .sort();

  return Promise.all(
    files.map(async (file) => {
      const sql = await readFile(path.join(migrationsDir, file), "utf8");
      return {
        version: Number(file.split("_")[0]),
        name: file,
        sql,
        checksum: createHash("sha256").update(sql).digest("hex"),
      };
    }),
  );
}

async function ensureMigrationTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      version INTEGER PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function status() {
  const migrations = await getMigrations();

  const exists = await pool.query(`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = 'schema_migrations'
    ) AS exists
  `);

  const applied = exists.rows[0].exists
    ? await pool.query("SELECT version, name, checksum FROM public.schema_migrations ORDER BY version")
    : { rows: [] };

  for (const migration of migrations) {
    const record = applied.rows.find(
      (row: { version: number }) => row.version === migration.version,
    );

    if (!record) {
      console.log(`PENDING  ${migration.name}`);
    } else if (record.checksum !== migration.checksum) {
      console.log(`CHECKSUM MISMATCH  ${migration.name}`);
    } else {
      console.log(`APPLIED  ${migration.name}`);
    }
  }

  if (migrations.length === 0) console.log("No migration files found.");
}

async function baseline() {
  const migrations = await getMigrations();
  const initial = migrations.find((migration) => migration.version === 1);

  if (!initial) {
    throw new Error("Initial migration 001 was not found.");
  }

  const result = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public'`,
  );

  const existingTables = result.rows.map((row: { table_name: string }) => row.table_name);
  const missing = requiredTables.filter((table) => !existingTables.includes(table));

  if (missing.length > 0) {
    throw new Error(`Cannot baseline. Missing tables: ${missing.join(", ")}`);
  }

  await ensureMigrationTable();

  const applied = await pool.query("SELECT version FROM public.schema_migrations");

  if (applied.rows.length > 0) {
    throw new Error("Migration history already exists. Check status before baselining.");
  }

  await pool.query(
    "INSERT INTO public.schema_migrations (version, name, checksum) VALUES ($1, $2, $3)",
    [initial.version, initial.name, initial.checksum],
  );

  console.log(`Baseline registered: ${initial.name}`);
  console.log("No existing tables or records were modified.");
}

async function migrate() {
  const migrations = await getMigrations();
  await ensureMigrationTable();

    const history = await pool.query(
    "SELECT COUNT(*)::int AS count FROM public.schema_migrations",
  );

  if (history.rows[0].count === 0) {
    const existing = await pool.query(
      `SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = ANY($1::text[])
      ) AS has_tables`,
      [requiredTables],
    );

    if (existing.rows[0].has_tables) {
      throw new Error(
        "Existing database detected without migration history. Run db:baseline first.",
      );
    }
  }

  for (const migration of migrations) {
    const result = await pool.query(
      "SELECT checksum FROM public.schema_migrations WHERE version = $1",
      [migration.version],
    );

    if (result.rows.length > 0) {
      if (result.rows[0].checksum !== migration.checksum) {
        throw new Error(`Checksum mismatch: ${migration.name}`);
      }
      console.log(`Already applied: ${migration.name}`);
      continue;
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(migration.sql);
      await client.query('RESET search_path');
      await client.query(
        "INSERT INTO public.schema_migrations (version, name, checksum) VALUES ($1, $2, $3)",
        [migration.version, migration.name, migration.checksum],
      );
      await client.query("COMMIT");
      console.log(`Applied: ${migration.name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

async function main() {
  const command = process.argv[2];

  if (command === "status") await status();
  else if (command === "baseline") await baseline();
  else if (command === "migrate") await migrate();
  else throw new Error("Use: status, baseline, or migrate");
}

main()
  .catch((error) => {
    console.error("Migration error:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
