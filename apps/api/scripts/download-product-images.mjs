
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "../../../");

const manifestPath = path.join(
  projectRoot,
  "product-image-sources.json"
);

const outputDir = path.join(
  projectRoot,
  "apps/web/public/images/products"
);

const QUALITY = 82;
const CONCURRENCY = 4;
const MAX_FILE_SIZE = 20 * 1024 * 1024;

async function downloadProduct(product) {
  if (product.matchApproved !== true || !product.sourceUrl) return "pending";

  const filename = path.basename(product.imageUrl);

  if (!filename.endsWith(".webp")) {
    console.log("Invalid output filename:", filename);
    return "failed";
  }

  const outputPath = path.join(outputDir, filename);

  try {
    await fs.access(outputPath);
    return "skipped";
  } catch {
    // File does not exist; continue.
  }

  try {
    const url = new URL(product.sourceUrl);

    if (url.protocol !== "https:") {
      throw new Error("Only HTTPS image sources are allowed");
    }

    const response = await fetch(url, {
      signal: AbortSignal.timeout(20000),
      redirect: "follow",
      headers: {
        "User-Agent": "EcommExe-ProductImageDownloader/1.0",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.toLowerCase().startsWith("image/")) {
      throw new Error(`Not an image: ${contentType}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (buffer.length === 0 || buffer.length > MAX_FILE_SIZE) {
      throw new Error("Invalid image size");
    }

    const metadata = await sharp(buffer).metadata();

    if (!metadata.width || !metadata.height) {
      throw new Error("Image dimensions could not be verified");
    }

    const tempPath = `${outputPath}.tmp.webp`;

    await sharp(buffer)
      .rotate()
      .webp({ quality: QUALITY })
      .toFile(tempPath);

    await fs.rename(tempPath, outputPath);

    console.log("Downloaded:", product.name);
    return "downloaded";
  } catch (error) {
    console.error(
      "Failed:",
      product.name,
      "-",
      error.message
    );

    return "failed";
  }
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });

  const manifest = JSON.parse(
    await fs.readFile(manifestPath, "utf8")
  );

  let downloaded = 0;
  let skipped = 0;
  let pending = 0;
  let failed = 0;

  for (let i = 0; i < manifest.length; i += CONCURRENCY) {
    const batch = manifest.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(downloadProduct)
    );

    downloaded += results.filter(x => x === "downloaded").length;
    skipped += results.filter(x => x === "skipped").length;
    pending += results.filter(x => x === "pending").length;
    failed += results.filter(x => x === "failed").length;
  }

  console.log("\nImage download summary");
  console.log("----------------------");
  console.log("Downloaded:", downloaded);
  console.log("Already present:", skipped);
  console.log("Awaiting verified URLs:", pending);
  console.log("Failed:", failed);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
