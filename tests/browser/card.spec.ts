import { expect, test, URLS } from "./extension.ts";

const HOST = "#willitbrick-card";
/** Longer than one check cycle, to prove that nothing appears late. */
const SETTLE_MS = 2500;

const exact: [file: string, url: string, name: string, risk: string][] = [
  ["amazon-tapo-p110", URLS.amazonIn, "TP-Link Tapo P110", "Medium risk"],
  ["amazon-ring", URLS.amazonCom, "Ring Indoor Cam (2nd Gen)", "High risk"],
  ["amazon-wemo", URLS.amazonCom, "Belkin Wemo Mini Smart Plug (WSP080)", "High risk"],
  ["amazon-bullets", URLS.amazonIn, "TP-Link Tapo C200", "Medium risk"],
  ["amazon-no-details", URLS.amazonCom, "Blink Mini 2", "High risk"],
  ["amazon-broken-tables", URLS.amazonIn, "TP-Link Tapo C210", "Medium risk"],
  ["flipkart-title-only", URLS.flipkart, "TP-Link Tapo C210", "Medium risk"],
  ["flipkart-table", URLS.flipkart, "TP-Link Tapo C200", "Medium risk"],
  ["flipkart-divs", URLS.flipkart, "TP-Link Tapo C200", "Medium risk"],
];
for (const [file, url, name, risk] of exact) {
  test(`shows the card on ${file}`, async ({ open }) => {
    const page = await open(url, file);
    await expect(page.locator(`${HOST} h2`)).toHaveText(name);
    await expect(page.locator(`${HOST} .risk`)).toHaveText(risk);
    await expect(page.locator(`${HOST} .row`)).toHaveCount(5);
  });
}

for (const [file, url] of [
  ["amazon-mount", URLS.amazonCom], ["amazon-kettle", URLS.amazonIn], ["amazon-no-title", URLS.amazonIn],
  ["blank", URLS.amazonIn], ["blank", URLS.flipkart], ["captcha", URLS.amazonIn], ["flipkart-error", URLS.flipkart],
] as const) {
  test(`stays hidden on ${file} (${new URL(url).hostname})`, async ({ open }) => {
    const page = await open(url, file);
    const errors: Error[] = [];
    page.on("pageerror", (e) => errors.push(e));
    const before = await page.content();
    await page.waitForTimeout(SETTLE_MS);
    await expect(page.locator(HOST)).toHaveCount(0);
    expect(await page.content()).toBe(before);
    expect(errors).toEqual([]);
  });
}

test("does not run on pages that are not products", async ({ open }) => {
  const urls = ["https://www.amazon.in/s?k=tapo", "https://www.amazon.in/gp/cart/view.html", "https://www.flipkart.com/search?q=tapo"];
  await Promise.all(urls.map(async (url) => {
    const page = await open(url, "amazon-tapo-p110");
    await page.waitForTimeout(SETTLE_MS);
    await expect(page.locator(HOST)).toHaveCount(0);
  }));
});

test("possible match shows no score and no answers", async ({ open }) => {
  const page = await open(URLS.amazonCom, "amazon-hs103p4");
  await expect(page.locator(`${HOST} h2`)).toHaveText("Possible match");
  await expect(page.locator(HOST)).toContainText("TP-Link Kasa HS103");
  await expect(page.locator(`${HOST} .risk, ${HOST} .row`)).toHaveCount(0);
});

test("every answer has a safe source link and a verified date", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  const rows = page.locator(`${HOST} .row`);
  await expect(rows).toHaveCount(5);
  for (const row of await rows.all()) {
    await expect(row.locator(".source")).toBeHidden();
    await row.locator("summary").click();
    await expect(row.locator(".source")).toBeVisible();
    await expect(row.locator(".source")).toContainText(/last verified \d+ \w+ \d{4}/);
    for (const link of await row.locator("a").all()) {
      await expect(link).toHaveAttribute("href", /^https:\/\//);
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveAttribute("target", "_blank");
    }
  }
  await expect(rows.nth(4)).toContainText("Inferred");
  await expect(rows.nth(0)).not.toContainText("Inferred");
});

test("closes with the button and stays closed", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  await page.locator(HOST).getByRole("button", { name: "Close WillItBrick" }).click();
  await expect(page.locator(HOST)).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
  await expect(page.locator(HOST)).toHaveCount(0);
});

test("closes with the keyboard", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  await page.locator(HOST).getByRole("button").focus();
  await page.keyboard.press("Escape");
  await expect(page.locator(HOST)).toHaveCount(0);
});

test("follows light and dark mode", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  const card = page.locator(`${HOST} .card`);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(card).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(card).toHaveCSS("background-color", "rgb(28, 32, 38)");
  await expect(card).toHaveCSS("color", "rgb(236, 239, 243)");
});

test("leaves the shop's page and buttons alone", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  await expect(page.locator(HOST)).toHaveCount(1);
  expect(await page.locator("body #willitbrick-card, body style").count()).toBe(0);
  await expect(page.locator("#productTitle")).toHaveCSS("color", "rgb(17, 17, 17)");
  await page.locator("#buy").click();
  await expect(page).toHaveTitle("BOUGHT");
});

test("fits a small window", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  await page.setViewportSize({ width: 320, height: 400 });
  const box = (await page.locator(`${HOST} .card`).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.y + box.height).toBeLessThanOrEqual(400);
});

test("updates when the page changes product without reloading", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  await expect(page.locator(`${HOST} h2`)).toHaveText("TP-Link Tapo P110");
  await page.evaluate(() => {
    document.querySelector("#productTitle")!.textContent = "Prestige Electric Kettle";
    document.querySelector("#prodDetails")!.remove();
    document.querySelector("#bylineInfo")!.textContent = "Brand: Prestige";
  });
  await expect(page.locator(HOST)).toHaveCount(0);
});

test("waits for details that load late", async ({ open }) => {
  const page = await open(URLS.flipkart, "flipkart-error");
  await page.evaluate(() => {
    document.title = "TP-Link Night Vision Camera Price in India - Buy online";
    setTimeout(() => {
      document.body.innerHTML = "<table><tr><td>Brand</td><td>TP-Link</td></tr><tr><td>Model Number</td><td>Tapo C200</td></tr></table>";
    }, 3000);
  });
  await expect(page.locator(`${HOST} h2`)).toHaveText("TP-Link Tapo C200", { timeout: 8000 });
});

test("sends no network requests of its own", async ({ open }) => {
  const page = await open(URLS.amazonIn, "amazon-tapo-p110");
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await expect(page.locator(HOST)).toHaveCount(1);
  await page.waitForTimeout(SETTLE_MS);
  expect(requests).toEqual([]);
});

test("stays small and away from the buy buttons", async ({ open }) => {
  const amazon = await open(URLS.amazonIn, "amazon-tapo-p110");
  const flipkart = await open(URLS.flipkart, "flipkart-table");
  for (const [page, side] of [[amazon, "left"], [flipkart, "right"]] as const) {
    await page.setViewportSize({ width: 1280, height: 720 });
    const box = (await page.locator(`${HOST} .card`).boundingBox())!;
    expect(box.height).toBeLessThan(340);
    if (side === "left") expect(box.x + box.width).toBeLessThan(400);
    else expect(box.x).toBeGreaterThan(880);
  }
});
