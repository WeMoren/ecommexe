
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

// Go from apps/api/scripts to the commerce-exe project root.
const projectRoot = path.resolve(scriptDir, "../../../");

dotenv.config({
  path: path.join(projectRoot, "apps/api/.env"),
});

const API_KEY = process.env.SERPAPI_API_KEY;

const inputPath = path.join(
  projectRoot,
  "product-image-sources.json"
);

const outputPath = path.join(
  projectRoot,
  "product-image-candidates.json"
);

if (!API_KEY) {
  throw new Error("SERPAPI_API_KEY is missing from apps/api/.env");
}

const args = process.argv.slice(2);

function getArg(name, fallback) {
  const item = args.find(arg => arg.startsWith(`--${name}=`));
  return item ? Number(item.split("=")[1]) : fallback;
}

const start = getArg("start", 0);
const limit = getArg("limit", 5);

async function searchProduct(product) {
  const query = `${product.name} official product image`;

  const params = new URLSearchParams({
    engine: "google_images",
    q: query,
    api_key: API_KEY,
    gl: "ng",
    hl: "en",
  });

  const response = await fetch(
    `https://serpapi.com/search.json?${params}`,
    { signal: AbortSignal.timeout(30000) }
  );

  if (!response.ok) {
    throw new Error(`SerpApi HTTP ${response.status}`);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return (data.images_results || [])
    .filter(item =>
      item.original?.startsWith("https://") &&
      item.unsafe !== true
    )
    .slice(0, 5)
    .map(item => ({
      title: item.title || "",
      source: item.source || "",
      imageUrl: item.original,
      pageUrl: item.link || "",
      width: item.original_width || null,
      height: item.original_height || null,
      licenseDetailsUrl: item.license_details_url || "",
      verified: false,
    }));
}

async function main() {
  const products = JSON.parse(
    await fs.readFile(inputPath, "utf8")
  );

  let existing = [];

  try {
    existing = JSON.parse(
      await fs.readFile(outputPath, "utf8")
    );
  } catch {
    // First discovery run.
  }

  const results = new Map(
    existing.map(item => [item.sku, item])
  );

  const batch = products
  .filter(product => !results.has(product.sku))
  .slice(start, start + limit);

  console.log(`Searching ${batch.length} products...`);

  for (const product of batch) {
    try {
      const candidates = await searchProduct(product);

      results.set(product.sku, {
        sku: product.sku,
        name: product.name,
        catalogueImage: product.imageUrl,
        candidates,
      });

      console.log(
        `${product.name}: ${candidates.length} candidates`
      );
    } catch (error) {
      console.error(`${product.name}: ${error.message}`);
    }
  }

  await fs.writeFile(
    outputPath,
    JSON.stringify([...results.values()], null, 2)
  );

  console.log("\nSaved:", outputPath);
  console.log("Products with search results:", results.size);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
