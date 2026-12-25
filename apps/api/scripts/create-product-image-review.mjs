
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "../../../");

const inputPath = path.join(
  projectRoot,
  "product-image-candidates.json"
);

const outputPath = path.join(
  projectRoot,
  "product-image-review.html"
);

async function main() {
  const products = JSON.parse(
    await fs.readFile(inputPath, "utf8")
  );

  const safeData = JSON.stringify(products)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>EcommExe Product Image Review</title>
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: Arial, sans-serif;
  background: #f1f5f9;
  color: #101b35;
}
header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #101b35;
  color: white;
  padding: 18px 24px;
}
header h1 { margin: 0 0 12px; font-size: 21px; }
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
input[type="search"] {
  padding: 11px;
  width: min(360px, 100%);
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}
button {
  padding: 11px 16px;
  border: 0;
  border-radius: 6px;
  background: #2563eb;
  color: white;
  cursor: pointer;
}
#progress { color: #bfdbfe; }
main { padding: 22px; }
.product {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px;
  margin-bottom: 20px;
}
.product h2 { font-size: 17px; margin: 0 0 6px; }
.meta { color: #64748b; font-size: 12px; margin-bottom: 14px; }
.candidates {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.candidate {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px;
  min-width: 0;
}
.candidate.selected {
  border: 2px solid #2563eb;
  background: #eff6ff;
}
.candidate img {
  width: 100%;
  height: 170px;
  object-fit: contain;
  background: #f8fafc;
  border-radius: 5px;
}
.candidate label {
  display: block;
  font-size: 13px;
  font-weight: bold;
  margin: 8px 0;
}
.candidate p {
  font-size: 11px;
  color: #64748b;
  overflow-wrap: anywhere;
}
.candidate a { font-size: 12px; color: #2563eb; }
.candidate input { margin-right: 5px; }
.hidden { display: none; }
@media(max-width:600px) {
  main { padding: 12px; }
  .product { padding: 12px; }
}
</style>
</head>
<body>
<header>
  <h1>EcommExe Product Image Review</h1>
  <div class="toolbar">
    <input id="search" type="search" placeholder="Search products or SKU...">
    <button id="export">Export selections</button>
    <span id="progress"></span>
  </div>
</header>
<main id="products"></main>

<script>
const products = ${safeData};
const storageKey = "ecommexe-image-review-selections";
const selections = JSON.parse(localStorage.getItem(storageKey) || "{}");

const container = document.getElementById("products");
const search = document.getElementById("search");
const progress = document.getElementById("progress");

function updateProgress() {
  progress.textContent =
    Object.keys(selections).length + " / " + products.length + " selected";
}

function render() {
  const query = search.value.toLowerCase();
  container.innerHTML = "";

  products
    .filter(p =>
      p.name.toLowerCase().includes(query) ||
      p.sku.toLowerCase().includes(query)
    )
    .forEach(product => {
      const card = document.createElement("section");
      card.className = "product";

      const heading = document.createElement("h2");
      heading.textContent = product.name;

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = product.sku;

      const candidates = document.createElement("div");
      candidates.className = "candidates";

      product.candidates.forEach((candidate, index) => {
        const item = document.createElement("div");
        item.className = "candidate";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "product-" + product.sku;
        radio.checked = selections[product.sku]?.index === index;

        const label = document.createElement("label");
        label.append(radio, document.createTextNode(" Select this image"));

        const img = document.createElement("img");
        img.src = candidate.imageUrl;
        img.alt = candidate.title || product.name;
        img.loading = "lazy";
        img.onerror = () => {
          img.alt = "Image unavailable. Open the source page below.";
          img.style.display = "none";
        };

        const title = document.createElement("p");
        title.textContent = candidate.title || "Untitled result";

        const source = document.createElement("p");
        source.textContent = "Source: " + (candidate.source || "Unknown");

        const link = document.createElement("a");
        link.href = candidate.pageUrl || candidate.imageUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open source page";

        radio.addEventListener("change", () => {
          selections[product.sku] = {
            index,
            candidate,
            matchApproved: true,
            rightsConfirmed: false
          };

          localStorage.setItem(storageKey, JSON.stringify(selections));
          document.querySelectorAll(
            '[name="product-' + CSS.escape(product.sku) + '"]'
          ).forEach(input => {
            input.closest(".candidate").classList.toggle(
              "selected",
              input.checked
            );
          });
          updateProgress();
        });

        item.append(label, img, title, source, link);
        item.classList.toggle("selected", radio.checked);
        candidates.appendChild(item);
      });

      card.append(heading, meta, candidates);
      container.appendChild(card);
    });

  updateProgress();
}

search.addEventListener("input", render);

document.getElementById("export").addEventListener("click", () => {
  const selected = products
    .filter(p => selections[p.sku])
    .map(p => ({
      sku: p.sku,
      name: p.name,
      catalogueImage: p.catalogueImage,
      ...selections[p.sku]
    }));

  const blob = new Blob(
    [JSON.stringify(selected, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "product-image-selections.json";
  link.click();
  URL.revokeObjectURL(url);
});

render();
</script>
</body>
</html>`;

  await fs.writeFile(outputPath, html, "utf8");

  console.log("Review dashboard created:");
  console.log(outputPath);
  console.log("Products available:", products.length);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
