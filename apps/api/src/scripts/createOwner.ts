
import "dotenv/config";
import bcrypt from "bcryptjs";
import pool from "../config/database.js";

async function createOwner() {
  const fullName = process.env.OWNER_NAME?.trim();
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD;

  if (!fullName || !email || !password) {
    throw new Error(
      "OWNER_NAME, OWNER_EMAIL and OWNER_PASSWORD must be configured."
    );
  }

  if (password.length < 12 || password.length > 128) {
    throw new Error("Owner password must contain 12–128 characters.");
  }

  if (fullName.length > 150 || email.length > 255) {
    throw new Error("Owner name or email exceeds the allowed length.");
  }

  const existingOwner = await pool.query(
    `SELECT id FROM admin_users
     WHERE role = 'super_admin'
     LIMIT 1`
  );

  if (existingOwner.rows.length > 0) {
    throw new Error(
      "A Super Admin account already exists. Owner creation stopped."
    );
  }

  const existingEmail = await pool.query(
    "SELECT id FROM admin_users WHERE email = $1 LIMIT 1",
    [email]
  );

  if (existingEmail.rows.length > 0) {
    throw new Error("This email address is already registered.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await pool.query(
    `INSERT INTO admin_users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'super_admin')`,
    [fullName, email, passwordHash]
  );

  console.log("Store owner Super Admin account created successfully.");
  console.log(`Owner email: ${email}`);
}

createOwner()
  .catch((error) => {
    console.error("Owner account creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
