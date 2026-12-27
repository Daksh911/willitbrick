import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, test as base, type BrowserContext, type Page } from "@playwright/test";

const dist = fileURLToPath(new URL("../../dist", import.meta.url));

export const URLS = {
  amazonIn: "https://www.amazon.in/Some-Product/dp/B000000001",
  amazonCom: "https://www.amazon.com/dp/B000000001?th=1",
  flipkart: "https://www.flipkart.com/some-product/p/itm000000001",
};

/** Starts Chromium with the built extension. Saved pages replace the real shops, so nothing goes online. */
export const test = base.extend<{ open: (url: string, file: string) => Promise<Page> }, { context_: BrowserContext }>({
  context_: [async ({}, use) => {
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    await use(context);
    await context.close();
  }, { scope: "worker" }],
  open: async ({ context_ }, use) => {
    const pages: Page[] = [];
    await use(async (url, file) => {
      const page = await context_.newPage();
      pages.push(page);
      const body = readFileSync(new URL(`pages/${file}.html`, import.meta.url), "utf8");
      await page.route("**/*", (route) =>
        route.request().isNavigationRequest() ? route.fulfill({ contentType: "text/html", body }) : route.abort());
      await page.goto(url);
      return page;
    });
    await Promise.all(pages.map((page) => page.close()));
  },
});
export { expect } from "@playwright/test";
