import type { Match, PageInfo, PhraseSets, Product } from "./types.ts";

/** Lower case, with punctuation turned into spaces, so "C200(EU)" becomes "c200 eu". */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();
}

function has(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function hasSet(text: string, sets: PhraseSets): boolean {
  return sets.some((set) => set.every((phrase) => has(text, phrase)));
}

const ACCESSORY = ["mount", "mounts", "bracket", "holder", "case", "skin", "skins", "sticker", "stickers", "adapter",
  "charger", "stand", "protector", "replacement", "silicone"];
const DEVICE = ["camera", "cam", "plug", "plugs", "socket", "outlet", "switch"];
const MADE_FOR = /\b(?:for|fits?|compatible with|designed for) (?:the |your |new )?/g;

/** True for titles such as "Wall mount for TP-Link Tapo C200". */
function isMadeFor(title: string, product: Product): boolean {
  // "Compatible with Google Assistant" is a normal feature, so "google" alone does not count.
  const names = [...product.match.brands, ...product.match.exact.map((set) => set[0]!)]
    .map((name) => (name === "google" ? "google nest" : name));
  for (const hit of title.matchAll(MADE_FOR)) {
    const rest = title.slice(hit.index + hit[0].length);
    if (names.some((name) => `${rest} `.startsWith(`${name} `))) return true;
  }
  return false;
}

/** Smart home model numbers such as C200, HS103P4 or WSP080. */
const MODEL_TOKEN = /^(?:c|p|h|l|s|t|d|hs|kp|ep|ks|kl|ec|tc|wsp|wls|wds)\d{3}[a-z0-9]*$/;

function otherModels(text: string, product: Product): string[] {
  const own = new Set([...product.match.exact, ...product.match.possible].flat());
  return text.split(" ").filter((token) => MODEL_TOKEN.test(token) && !own.has(token));
}

function matchOne(page: PageInfo, product: Product): "exact" | "possible" | null {
  const rules = product.match;
  const title = normalize(page.title);
  const brands = page.brands.map(normalize).filter(Boolean);
  const models = page.models.map(normalize).filter(Boolean);
  const all = [title, ...models].join(" | ");

  const brandInDetails = brands.some((b) => rules.brands.some((name) => has(b, name)));
  // A listing sold under another brand is a different product or an accessory.
  if (brands.length > 0 && !brandInDetails) return null;
  if (rules.exclude.some((phrase) => has(all, phrase))) return null;
  if (isMadeFor(title, product)) return null;

  const accessory = ACCESSORY.some((word) => has(title, word));
  if (accessory && !DEVICE.some((word) => has(title, word))) return null;

  const exactTitle = hasSet(title, rules.exact);
  const exactModel = models.some((model) => hasSet(model, rules.exact));
  const brandKnown = brandInDetails || rules.brands.some((name) => has(title, name));

  if (!exactTitle && !exactModel) {
    return brandKnown && (hasSet(title, rules.possible) || models.some((m) => hasSet(m, rules.possible)))
      ? "possible"
      : null;
  }

  const uncertain =
    !brandKnown ||
    accessory ||
    rules.doubt.some((phrase) => has(all, phrase)) ||
    otherModels(all, product).length > 0;
  return uncertain ? "possible" : "exact";
}

/** Returns null when the page shows nothing from the database. */
export function matchProduct(page: PageInfo, products: Product[]): Match | null {
  const exact: Product[] = [];
  const possible: Product[] = [];
  for (const product of products) {
    const result = matchOne(page, product);
    if (result === "exact") exact.push(product);
    if (result === "possible") possible.push(product);
  }
  if (exact.length === 1) return { kind: "exact", product: exact[0]! };
  const candidates = [...exact, ...possible];
  return candidates.length > 0 ? { kind: "possible", products: candidates } : null;
}
