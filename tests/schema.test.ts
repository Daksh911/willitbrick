import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadProducts, validate } from "../scripts/data.ts";
import type { Product } from "../src/types.ts";

const products = loadProducts();
const sample = () => structuredClone(products.find((p) => p.id === "tapo-c200")!) as any;

test("schema: all 10 product files are valid", () => {
  assert.equal(products.length, 10);
  for (const p of products) assert.ok(validate(p), `${p.id}: ${JSON.stringify(validate.errors)}`);
});

const broken: [string, (p: any) => void][] = [
  ["missing answer", (p) => delete p.answers.worksOffline],
  ["invented value", (p) => (p.answers.worksOffline.value = "maybe")],
  ["no source", (p) => (p.answers.worksOffline.sources = [])],
  ["source without proof text", (p) => (p.answers.worksOffline.sources[0].mustContain = [])],
  ["insecure source link", (p) => (p.answers.worksOffline.sources[0].url = "http://example.com")],
  ["script link", (p) => (p.answers.worksOffline.sources[0].url = "javascript:alert(1)")],
  ["missing verified date", (p) => delete p.answers.worksOffline.lastVerified],
  ["badly written date", (p) => (p.answers.supportEnd.date = "11/7/2027")],
  ["support date missing", (p) => delete p.answers.supportEnd.date],
  ["unknown that claims a source states it", (p) => (p.answers.subscription.value = "unknown")],
  ["unknown field", (p) => (p.rating = 5)],
  ["upper-case match phrase", (p) => (p.match.exact = [["C200"]])],
  ["empty match set", (p) => (p.match.exact = [[]])],
];
for (const [name, change] of broken) {
  test(`schema: rejects ${name}`, () => {
    const product = sample();
    change(product);
    assert.equal(validate(product), false);
  });
}

test("data: only the shutdown answer may be inferred", () => {
  for (const p of products) {
    for (const [key, answer] of Object.entries(p.answers)) {
      if (answer.basis === "inferred") assert.equal(key, "afterShutdown", p.id);
    }
  }
});

test("data: dates are real and not in the future", () => {
  const today = new Date().toISOString().slice(0, 10);
  const isReal = (d: string) => new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
  for (const p of products as Product[]) {
    for (const a of Object.values(p.answers)) assert.ok(isReal(a.lastVerified) && a.lastVerified <= today, p.id);
    if (p.answers.supportEnd.date) assert.ok(isReal(p.answers.supportEnd.date), p.id);
  }
});

test("manifest: asks for no permissions and only the three shops", () => {
  const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));
  for (const key of ["permissions", "host_permissions", "optional_permissions", "background"]) assert.equal(manifest[key], undefined);
  for (const pattern of manifest.content_scripts[0].matches) {
    assert.match(pattern, /^https:\/\/www\.(amazon\.in|amazon\.com|flipkart\.com)\//);
  }
});

test("source code: makes no network requests and stores nothing", () => {
  for (const file of ["content", "card", "match", "page", "score"]) {
    const code = readFileSync(new URL(`../src/${file}.ts`, import.meta.url), "utf8");
    assert.doesNotMatch(code, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|chrome\.|innerHTML/, file);
  }
});
