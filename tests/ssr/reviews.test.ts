import assert from "node:assert/strict";
import test from "node:test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer";
import { startTestRuntime } from "./support/runtime";

test("built reviews page keeps styles, fits mobile and desktop, and opens accessible screenshots", { timeout: 90_000 }, async t => {
  assert.ok(process.env.TEST_DATABASE_URL, "Use the dedicated local/CI test database");
  const runtime = await startTestRuntime();
  t.after(runtime.close);
  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  t.after(() => browser.close());
  for (const width of [390, 1280]) {
    await t.test(`viewport ${width}`, async () => {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport({ width, height: 844 });
      await page.goto(`${runtime.origin}/reviews/`, { waitUntil: "networkidle2" });
      await page.waitForFunction(() => document.documentElement.dataset.hydrated === "true");
      // The existing consent dialog intentionally blocks the page until chosen.
      await page.waitForSelector('[aria-labelledby="consent-dialog-title"]');
      await page.evaluate(() => {
        const button = Array.from(document.querySelectorAll("button")).find(x => x.textContent === "Только необходимые");
        button?.click();
      });
      await page.waitForSelector('[aria-labelledby="consent-dialog-title"]', { hidden: true });
      assert.equal(await page.$eval("html", el => el.scrollWidth <= window.innerWidth), true);
      assert.equal(await page.$$("main article").then(x => x.length), 9);
      assert.ok(await page.$eval("body", () => document.styleSheets.length > 0));
      const screenshotDirectory = process.env.REVIEWS_QA_OUTPUT_DIR;
      if (screenshotDirectory) {
        await mkdir(screenshotDirectory, { recursive: true });
        await page.screenshot({ path: path.join(screenshotDirectory, `reviews-${width}.png`) });
      }
      const trigger = 'a[href="/reviews/feedback.webp"]';
      await page.click(trigger);
      await page.waitForSelector('[role="dialog"]');
      assert.equal(await page.$eval('[role="dialog"]', el => {
        const r = el.getBoundingClientRect();
        return r.width > 100 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1;
      }), true);
      assert.equal(await page.$eval('[role="dialog"] h2', el => el.textContent), "О сроках, понятном языке и доработках");
      if (screenshotDirectory) await page.screenshot({ path: path.join(screenshotDirectory, `review-dialog-${width}.png`) });
      // A mounted portal is visible before Radix completes its focus/layer effects.
      // Wait for keyboard focus, as a visitor would, before testing Escape.
      await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Закрыть скриншот");
      await page.keyboard.press("Escape");
      await page.waitForSelector('[role="dialog"]', { hidden: true });
      // Radix restores focus in its deferred close cleanup after the portal disappears.
      await page.waitForFunction(() => document.activeElement?.getAttribute("href") === "/reviews/feedback.webp", { timeout: 5_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("href")), "/reviews/feedback.webp");
      await context.close();
    });
  }
});
