import assert from "node:assert/strict";
import { test } from "node:test";
import { loadProducts } from "../scripts/data.ts";
import { scoreRisk } from "../src/score.ts";
import type { Answers, Risk } from "../src/types.ts";

const today = new Date("2026-12-27T12:00:00Z");
const base = { summary: "", basis: "stated" as const, sources: [], lastVerified: "2026-12-27" };

function answers(change: Partial<Record<keyof Answers, string>> = {}, date = "2030-01-01"): Answers {
  const values = { worksOffline: "yes", accountRequired: "no", subscription: "no", supportEnd: "date", afterShutdown: "most", ...change };
  const result = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { ...base, value }]));
  if (values.supportEnd === "date") Object.assign(result.supportEnd!, { date, atLeast: true });
  return result as unknown as Answers;
}

const cases: [string, Risk, Answers][] = [
  ["everything good", "Low", answers()],
  ["an account alone does not raise the risk", "Low", answers({ accountRequired: "yes" })],
  ["optional plan is fine", "Low", answers({ subscription: "optional" })],
  ["partly offline", "Medium", answers({ worksOffline: "partly" })],
  ["some functions survive", "Medium", answers({ afterShutdown: "some" })],
  ["paid plan required", "Medium", answers({ subscription: "required" })],
  ["paid plan unknown", "Medium", answers({ subscription: "unknown" })],
  ["support date unknown", "Medium", answers({ supportEnd: "unknown" })],
  ["support ends in exactly 24 months", "Medium", answers({}, "2028-12-27")],
  ["support ends one day after that", "Low", answers({}, "2028-12-28")],
  ["support ends today", "Medium", answers({}, "2026-12-27")],
  ["support ended yesterday", "High", answers({}, "2026-12-26")],
  ["nothing works offline", "High", answers({ worksOffline: "no" })],
  ["nothing survives", "High", answers({ afterShutdown: "none" })],
  ["offline unknown", "Unknown", answers({ worksOffline: "unknown" })],
  ["shutdown unknown", "Unknown", answers({ afterShutdown: "unknown" })],
  ["two other unknowns", "Medium", answers({ accountRequired: "unknown", subscription: "unknown" })],
  ["three unknowns", "Unknown", answers({ accountRequired: "unknown", subscription: "unknown", supportEnd: "unknown" })],
  ["too many unknowns beats high", "Unknown", answers({ worksOffline: "no", accountRequired: "unknown", subscription: "unknown", supportEnd: "unknown" })],
];
for (const [name, expected, input] of cases) {
  test(`score: ${name}`, () => assert.equal(scoreRisk(input, today), expected));
}

test("score: every product on 27 Dec 2026", () => {
  assert.deepEqual(Object.fromEntries(loadProducts().map((p) => [p.id, scoreRisk(p.answers, today)])), {
    "blink-mini-2": "High",
    "google-nest-cam-indoor-wired-3rd-gen": "High",
    "kasa-hs103": "Medium",
    "ring-indoor-cam-2nd-gen": "High",
    "tapo-c200": "Medium",
    "tapo-c210": "Medium",
    "tapo-p110": "Medium",
    "tapo-p110m": "Medium",
    "wemo-mini-wsp080": "High",
    "xiaomi-smart-camera-c200": "Medium",
  });
});
