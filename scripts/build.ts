import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { loadProducts } from "./data.ts";

const products = loadProducts();
// mustContain is only for checking sources, so it does not ship.
const shipped = JSON.stringify(products, (key, value) => (key === "mustContain" || key === "$schema" ? undefined : value));

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
await build({
  entryPoints: ["src/content.ts"],
  outfile: "dist/content.js",
  bundle: true,
  format: "iife",
  target: "chrome120",
  charset: "utf8",
  define: { PRODUCTS: shipped },
});
const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
manifest.version = JSON.parse(readFileSync("package.json", "utf8")).version;
writeFileSync("dist/manifest.json", JSON.stringify(manifest, null, 2));
cpSync("icons", "dist/icons", { recursive: true });
console.log(`Built dist/ with ${products.length} products.`);
