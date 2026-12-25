
import "dotenv/config";
import pool from "../config/database.js";
import { catalogue } from "../data/catalogue.js";

type ExistingProduct = {
  id: string;
  category_id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  image_url: string;
};

async function seedProducts() {
  const client = await pool.connect();

  try {
    // Validate the catalogue before touching the database.
    const seenSkus = new Set<string>();
    const seenSlugs = new Set<string>();

    for (const product of catalogue) {
      if (seenSkus.has(product.sku)) {
        throw new Error(`Duplicate catalogue SKU: ${product.sku}`);
      }

      if (seenSlugs.has(product.slug)) {
        throw new Error(`Duplicate catalogue slug: ${product.slug}`);
      }

      seenSkus.add(product.sku);
      seenSlugs.add(product.slug);

      if (
        !product.categorySlug ||
        !product.name ||
        !product.description ||
        !product.imageUrl ||
        !Number.isFinite(product.price) ||
        product.price < 0
      ) {
        throw new Error(`Invalid catalogue record: ${product.sku}`);
      }
    }

    await client.query("BEGIN");

    // Load existing category IDs.
    const categoryResult = await client.query(
      "SELECT id, slug FROM categories",
    );

    const categoryIds = new Map<string, string>();

    for (const category of categoryResult.rows) {
      categoryIds.set(category.slug, String(category.id));
    }

    let insertedCount = 0;
    let skippedCount = 0;

    for (const product of catalogue) {
      const categoryId = categoryIds.get(product.categorySlug);

      if (!categoryId) {
        throw new Error(
          `Category not found: ${product.categorySlug} (${product.sku})`,
        );
      }

      // Check both unique identifiers before inserting.
      const existingResult = await client.query<ExistingProduct>(
        `
          SELECT
            id,
            category_id,
            sku,
            name,
            slug,
            description,
            price,
            image_url
          FROM products
          WHERE sku = $1 OR slug = $2
          FOR UPDATE
        `,
        [product.sku, product.slug],
      );

      if (existingResult.rows.length > 0) {
        if (existingResult.rows.length !== 1) {
          throw new Error(
            `SKU/slug conflict with multiple database records: ${product.sku}`,
          );
        }

        const existing = existingResult.rows[0];

        const isIdentical =
          existing.sku === product.sku &&
          existing.slug === product.slug &&
          String(existing.category_id) === categoryId &&
          existing.name === product.name &&
          existing.description === product.description &&
          Number(existing.price) === product.price &&
          existing.image_url === product.imageUrl;

        if (!isIdentical) {
          throw new Error(
            `Existing product conflicts with catalogue record: ${product.sku}. No changes made.`,
          );
        }

        skippedCount++;
        continue;
      }

      await client.query(
        `
          INSERT INTO products (
            category_id,
            sku,
            name,
            slug,
            description,
            price,
            image_url,
            rating,
            review_count,
            is_active
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 0, TRUE)
        `,
        [
          categoryId,
          product.sku,
          product.name,
          product.slug,
          product.description,
          product.price,
          product.imageUrl,
        ],
      );

      insertedCount++;
    }

    await client.query("COMMIT");

    const totalResult = await client.query(`
      SELECT COUNT(*)::integer AS total
      FROM products
      WHERE is_active = TRUE
    `);

    const categoryCounts = await client.query(`
      SELECT
        c.name AS category,
        COUNT(p.id)::integer AS product_count
      FROM categories c
      LEFT JOIN products p
        ON p.category_id = c.id
        AND p.is_active = TRUE
      GROUP BY c.id, c.name
      ORDER BY c.id
    `);

    console.log("\nCatalogue import completed.");
    console.log(`Catalogue records: ${catalogue.length}`);
    console.log(`Inserted: ${insertedCount}`);
    console.log(`Already present: ${skippedCount}`);
    console.log(`Active database products: ${totalResult.rows[0].total}`);
    console.table(categoryCounts.rows);

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("\nCatalogue import failed. All changes rolled back.");
    console.error(error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seedProducts();
