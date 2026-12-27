import type { PageInfo } from "./types.ts";

const BRAND_LABELS = ["brand", "brand name", "manufacturer"];
const MODEL_LABELS = ["model", "model number", "item model number", "model name", "part number"];
const MAX_VALUE_LENGTH = 100;

/** Reads the product details, or returns null if this is not a product page we understand. */
export function readPage(doc: Document, url: URL): PageInfo | null {
  if (/(^|\.)amazon\.(in|com)$/.test(url.hostname)) return readAmazon(doc);
  if (/(^|\.)flipkart\.com$/.test(url.hostname)) return readFlipkart(doc);
  return null;
}

function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/[\u200e\u200f]/g, "").replace(/\s+/g, " ").trim();
}

function addRow(page: PageInfo, rawLabel: string, value: string): void {
  const label = rawLabel.toLowerCase().replace(/\s*:$/, "");
  if (!value || value.length > MAX_VALUE_LENGTH) return;
  if (BRAND_LABELS.includes(label) && !page.brands.includes(value)) page.brands.push(value);
  if (MODEL_LABELS.includes(label) && !page.models.includes(value)) page.models.push(value);
}

function readAmazon(doc: Document): PageInfo | null {
  const title = clean(doc.querySelector("#productTitle")?.textContent);
  if (!title) return null;
  const page: PageInfo = { title, brands: [], models: [] };

  for (const row of doc.querySelectorAll("#productOverview_feature_div tr, #prodDetails tr, #technicalSpecifications_feature_div tr")) {
    const [label, value] = row.querySelectorAll("th, td");
    if (label && value) addRow(page, clean(label.textContent), clean(value.textContent));
  }
  for (const item of doc.querySelectorAll("#detailBullets_feature_div li")) {
    const [label, ...rest] = clean(item.textContent).split(":");
    addRow(page, clean(label), clean(rest.join(":")));
  }
  if (page.brands.length === 0) {
    const byline = clean(doc.querySelector("#bylineInfo")?.textContent);
    const brand = /^(?:Brand: (.+)|Visit the (.+) Store)$/.exec(byline);
    if (brand) page.brands.push((brand[1] ?? brand[2])!);
  }
  return page;
}

/** Flipkart changes its class names often, so this uses the page title and visible labels instead. */
function readFlipkart(doc: Document): PageInfo | null {
  const heading = clean(doc.querySelector("h1")?.textContent);
  const fromTitle = /^(.+?) Price in India\b/.exec(clean(doc.title))?.[1];
  const title = heading || fromTitle;
  if (!title) return null;
  const page: PageInfo = { title, brands: [], models: [] };

  const labels = ["Brand", "Model Number", "Model Name"].map((l) => `normalize-space(.)='${l}'`).join(" or ");
  const found = doc.evaluate(`//body//*[not(*) and (${labels})]`, doc, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < found.snapshotLength; i++) {
    const label = found.snapshotItem(i) as Element;
    const value = label.nextElementSibling ?? label.parentElement?.nextElementSibling;
    addRow(page, clean(label.textContent), clean(value?.textContent));
  }
  return page;
}
