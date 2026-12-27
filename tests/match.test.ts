import assert from "node:assert/strict";
import { test } from "node:test";
import { loadProducts } from "../scripts/data.ts";
import { matchProduct, normalize } from "../src/match.ts";

const products = loadProducts();

function match(title: string, brands: string[] = [], models: string[] = []): string {
  const result = matchProduct({ title, brands, models }, products);
  if (!result) return "none";
  return result.kind === "exact" ? result.product.id : `possible:${result.products.map((p) => p.id).join()}`;
}

const cases: [name: string, expected: string, title: string, brands?: string[], models?: string[]][] = [
  // Exact matches. Titles marked (live) were seen on the real sites on 2026-12-27.
  ["Tapo C200 (live)", "tapo-c200", "TP-Link Tapo C200 360 degree Pan/Tilt Wi-Fi 1080p 2MP Home Smart Security Camera"],
  ["Tapo C210 (live)", "tapo-c210", "TP-Link Tapo C210 1296p 3MP Pan/Tilt Home Wi-Fi Smart Security Camera"],
  ["Tapo P110 (live)", "tapo-p110", "Tapo P110 16A Wi-Fi Smart Plug with Energy Monitoring, Suitable for High-Power Appliances", ["Tapo"], ["Tapo P110"]],
  ["Tapo P110, brand between (live)", "tapo-p110", "Tapo TP-Link P110 Mini 16A Smart Wi-Fi Plug, Energy Monitoring", ["Tapo"]],
  ["Tapo P110M", "tapo-p110m", "TP-Link Tapo P110M Matter Smart Plug"],
  ["Ring Indoor Cam (live)", "ring-indoor-cam-2nd-gen", "Ring Indoor Cam (2nd Gen), Security in 1080p HD video, Black"],
  ["Blink Mini 2", "blink-mini-2", "Blink Mini 2 (2024) — Plug-in smart security camera"],
  ["Nest Cam Indoor", "google-nest-cam-indoor-wired-3rd-gen", "Google Nest Cam Indoor (Wired, 3rd Gen) - Compatible with Google Assistant"],
  ["Xiaomi C200", "xiaomi-smart-camera-c200", "Xiaomi Smart Camera C200, 1080p"],
  ["Xiaomi by model code", "xiaomi-smart-camera-c200", "Xiaomi 360 Camera", ["Xiaomi"], ["MJSXJ14CM"]],
  ["Kasa HS103", "kasa-hs103", "Kasa Smart Plug HS103, WiFi Outlet", ["Kasa Smart", "TP-Link"], ["HS103"]],
  ["Wemo WSP080", "wemo-mini-wsp080", "Wemo WiFi Smart Plug", ["WEMO"], ["WSP080"]],
  ["model only in details", "tapo-c200", "TP-Link Wifi 360 Degree Night Vision Camera", ["TP-Link"], ["Tapo C200"]],
  ["region suffix", "tapo-c200", "Tapo Camera", ["Tapo"], ["Tapo C200(EU)"]],

  // Not certain, so no score.
  ["multipack model (live)", "possible:kasa-hs103", "Kasa Smart Plug HS103P4, Smart Wi-Fi Outlet, 4-Pack, White", ["Kasa Smart", "TP-Link"], ["HS103P4"]],
  ["C210P2 (live)", "possible:tapo-c210", "Tapo 2K Pan Tilt Security Camera for Baby Monitor, Dog Camera, C210P2", ["TP-Link"], ["Tapo C210P2"]],
  ["generation missing (live)", "possible:ring-indoor-cam-2nd-gen", "Ring Indoor Cam, Home or business security in 1080p HD video, 2-pack, Black"],
  ["details contradict title", "possible:tapo-c200", "Tapo C200 Security Camera", ["Tapo"], ["Tapo C220"]],
  ["two models in title", "possible:tapo-c200,tapo-c210", "TP-Link Tapo C200 / C210 Security Camera"],
  ["bundle", "possible:tapo-c200", "TP-Link Tapo C200 Camera and Tapo H100 Hub"],
  ["P110 that mentions Matter", "possible:tapo-p110", "Tapo P110 Matter Smart Plug"],
  ["no brand anywhere", "possible:kasa-hs103", "HS103 Smart Plug"],
  ["Wemo without model", "possible:wemo-mini-wsp080", "Wemo Mini Smart Plug, WiFi Enabled"],

  // Must show nothing.
  ["Blink Mini 2K+ (live)", "none", "Blink Mini 2K+ (newest model) – Plug-in Home & Pet Indoor Security Camera with 2K video", ["Blink"]],
  ["first Blink Mini", "none", "Blink Mini - Compact indoor plug-in smart security camera", ["Blink"]],
  ["Ring Indoor Cam 2K (live)", "none", "Ring Indoor Cam 2K, Retinal 2K for crisp video, 2-pack, White", ["Ring"]],
  ["Ring Pan-Tilt (live)", "none", "Ring Pan-Tilt Indoor Camera | 360° Pan Coverage | HD Video", ["Ring"]],
  ["older Nest Cam", "none", "Google Nest Cam (Indoor, Wired) - 2nd Gen"],
  ["Tapo C200C", "none", "TP-Link Tapo C200C Security Camera"],
  ["Tapo C220", "none", "TP-Link Tapo C220 2K 4MP Camera", ["Tapo"], ["Tapo C220"]],
  ["same number, other brand", "none", "CP PLUS C200 Camera", ["CP PLUS"], ["C200"]],
  ["similar number (live)", "none", "ZEB-SP110, Smart Wi-Fi Plug Compatible with Google Assistant & Alexa", ["ZEBRONICS"]],
  ["mount, no brand field (live)", "none", "Baby Monitor Flexible Mount for TP-Link Tapo C200 C210 Cameras (Twist)"],
  ["mount, other brand (live)", "none", "Metal Wall Mount Bracket for Google Nest Camera 3rd Gen Indoor Wired", ["Kaltvorn"], ["g3-001"]],
  ["case (live)", "none", "Alarm Clock Case for Blink Mini - Black Version - NOT Compatible with Blink Mini 2", ["Wasserstein"]],
  ["accessory without device word", "none", "Tapo C200 Wall Bracket"],
  ["unrelated product", "none", "Prestige Electric Kettle 1.5 L"],
  ["empty title", "none", ""],
];

for (const [name, expected, title, brands, models] of cases) {
  test(`match: ${name}`, () => assert.equal(match(title, brands, models), expected));
}

test("Tapo C200 and Xiaomi C200 are never mixed up", () => {
  assert.equal(match("Xiaomi C200 Camera", ["Xiaomi"], ["C200"]), "xiaomi-smart-camera-c200");
  assert.equal(match("Tapo C200 Camera", ["TP-Link"], ["C200"]), "tapo-c200");
});

test("normalize removes punctuation and case", () => {
  assert.equal(normalize("TP-Link Tapo C200(EU)"), "tp link tapo c200 eu");
});
