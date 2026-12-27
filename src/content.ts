import { removeCard, showCard } from "./card.ts";
import { matchProduct } from "./match.ts";
import { readPage } from "./page.ts";
import type { Match, Product } from "./types.ts";

/** Filled in by scripts/build.ts from data/products. */
declare const PRODUCTS: Product[];

const CHECK_EVERY_MS = 1000;
/** Details often load after the title, so keep reading the page for a while after it changes. */
const CHECKS_AFTER_CHANGE = 15;

let lastPage = "";
let checksLeft = 0;
let shown = "";
const closed = new Set<string>();

function keyOf(match: Match | null): string {
  if (!match) return "";
  return match.kind === "exact" ? match.product.id : `possible:${match.products.map((p) => p.id).join()}`;
}

function check(): void {
  const current = `${location.pathname}|${document.title}|${document.querySelector("#productTitle")?.textContent ?? ""}`;
  if (current !== lastPage) {
    lastPage = current;
    checksLeft = CHECKS_AFTER_CHANGE;
  }
  if (checksLeft <= 0) return;
  checksLeft--;

  const page = readPage(document, new URL(location.href));
  const match = page && matchProduct(page, PRODUCTS);
  const key = keyOf(match);
  if (key === shown) return;
  shown = key;
  if (!match || closed.has(key)) removeCard();
  else showCard(match, new Date(), () => closed.add(key));
}

function safeCheck(): void {
  try {
    check();
  } catch {
    // Never let a surprise in the page layout affect shopping.
    clearInterval(timer);
    removeCard();
  }
}

const timer = setInterval(safeCheck, CHECK_EVERY_MS);
safeCheck();
