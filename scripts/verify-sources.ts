/**
 * Re-opens every source link and checks that the page still contains the text behind each answer.
 * PDFs can only be read on macOS. Pages that refuse automated readers are reported, never worked around.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadProducts } from "./data.ts";

const ENTITIES: Record<string, string> = { amp: "&", nbsp: " ", quot: '"', apos: "'", lt: "<", gt: ">", rsquo: "'", ndash: "-", reg: "", zwj: "" };

function toText(html: string): string {
  return html
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all);
}

function flat(text: string): string {
  return text.replace(/[\u2018\u2019]/g, "'").replace(/[\u200b-\u200f]/g, "").replace(/\s+/g, " ").replace(/ ([.,])/g, "$1").toLowerCase();
}

function pdfText(bytes: Uint8Array): string {
  if (process.platform !== "darwin") throw new Error("PDF: check by hand");
  const dir = mkdtempSync(join(tmpdir(), "source-"));
  try {
    const file = join(dir, "source.pdf");
    writeFileSync(file, bytes);
    const script = "ObjC.import('Quartz'); function run(a) { return $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(a[0])).string.js }";
    return execFileSync("osascript", ["-l", "JavaScript", "-e", script, file], { encoding: "utf8", maxBuffer: 1e8 });
  } finally {
    rmSync(dir, { recursive: true });
  }
}

async function read(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)", "accept-language": "en" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const isPdf = response.headers.get("content-type")?.includes("pdf");
  return flat(isPdf ? pdfText(new Uint8Array(await response.arrayBuffer())) : toText(await response.text()));
}

const checks = loadProducts().flatMap((product) =>
  Object.entries(product.answers).flatMap(([key, answer]) =>
    (answer.sources as { url: string; mustContain: string[] }[]).map((source) => ({ name: `${product.id} ${key}`, value: answer.value, ...source }))));

const pages = new Map<string, Promise<string>>();
for (const { url } of checks) if (!pages.has(url)) pages.set(url, read(url));
await Promise.allSettled(pages.values());

let failed = 0;
for (const check of checks) {
  let problem = "";
  try {
    const text = await pages.get(check.url)!;
    const missing = check.mustContain.filter((phrase) => !text.includes(flat(phrase)));
    if (missing.length > 0) problem = `text not found: ${missing.join(" | ")}`;
  } catch (error) {
    problem = String(error);
  }
  if (problem) failed++;
  console.log(`${problem ? "FAIL" : check.mustContain.length ? "ok  " : "open"} ${check.name} = ${check.value}  ${check.url}${problem ? `\n     ${problem}` : ""}`);
}
console.log(`\n${pages.size} pages, ${checks.length} checks, ${failed} failed`);
process.exitCode = failed > 0 ? 1 : 0;
