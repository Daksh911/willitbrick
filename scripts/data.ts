import { readdirSync, readFileSync } from "node:fs";
import { Ajv } from "ajv";
import type { Product } from "../src/types.ts";

const root = new URL("../data/", import.meta.url);
export const schema = JSON.parse(readFileSync(new URL("product.schema.json", root), "utf8"));
export const validate = new Ajv({ allErrors: true, strict: false }).compile<Product>(schema);

/** Loads every product file. Throws if any file breaks the schema. */
export function loadProducts(): Product[] {
  return readdirSync(new URL("products/", root)).filter((f) => f.endsWith(".json")).sort().map((file) => {
    const product: unknown = JSON.parse(readFileSync(new URL(`products/${file}`, root), "utf8"));
    if (!validate(product)) throw new Error(`${file}: ${JSON.stringify(validate.errors, null, 2)}`);
    if (file !== `${product.id}.json`) throw new Error(`${file}: file name must match id "${product.id}"`);
    return product;
  });
}
