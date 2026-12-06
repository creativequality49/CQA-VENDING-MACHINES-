import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

// Run against the built app. Screenshots and JSON are optional local artifacts.
const base = new URL(process.argv[2] || "http://127.0.0.1:3000");
const evidence = process.argv[3];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const widths = [360, 390, 768, 1024, 1440, 1920];
const products = {
  Essentials: ["Essential T-shirt", "Joggers"],
  Signature: ["Signature Hoodie", "Zip-up Hoodie"],
  Performance: ["Sports Bra", "Performance Leggings", "Athletic Shorts"],
  Accessories: ["Gym Bag"],
};
const results = [];
if (evidence) await mkdir(evidence, { recursive: true });

async function screenshot(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + ".png"), animations: "disabled", fullPage: true });
}

function checkResponse(response) {
  assert.equal(response?.status(), 200, `Unable to open ${response?.url()}`);
}

async function checkLayout(page) {
  const layout = await page.evaluate(() => {
    const outside = Array.from(document.querySelectorAll("main button, main input, main select, main a"))
      .filter(element => element.getClientRects().length)
      .filter(element => {
        const rect = element.getBoundingClientRect();
        return rect.left < -1 || rect.right > innerWidth + 1;
      }).map(element => element.textContent.trim() || element.getAttribute("name"));
    return { overflow: document.documentElement.scrollWidth - innerWidth, outside };
  });
  assert.ok(layout.overflow <= 1, `Page overflows by ${layout.overflow}px`);
  assert.deepEqual(layout.outside, [], "A visible kiosk control is outside the viewport");
}

async function verifyViewport(width) {
  const mobile = width <= 390;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 1000 },
    hasTouch: mobile, reducedMotion: "reduce",
  });
  const failures = [];
  const writes = [];
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(error.message));
  page.on("response", response => {
    if (new URL(response.url()).origin !== base.origin || response.status() < 400) return;
    if (["document", "image", "script", "stylesheet", "font"].includes(response.request().resourceType())) {
      failures.push(response.status() + " " + new URL(response.url()).pathname);
    }
  });
  // This check follows an enquiry to the form, never delivering it or starting checkout.
  await context.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== base.origin) return route.abort();
    if (!["HEAD", "GET"].includes(request.method())) {
      if (url.pathname.startsWith("/api/")) writes.push(request.method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  try {
    checkResponse(await page.goto(base.href));
    const entry = page.locator('main a[href="/activewear"]');
    assert.equal(await entry.count(), 1, "The homepage must offer one Activewear kiosk selection");
    assert.equal(await page.locator('header nav a[href="/activewear"]').count(), 0, "Use the homepage kiosk rather than adding a header tab");
    await entry.focus();
    await entry.press("Enter");
    await page.waitForURL(url => url.pathname === "/activewear");
    const nav = page.getByRole("navigation", { name: "Collections" });
    const grid = page.getByRole("region", { name: "Product selection" });
    const detail = page.getByRole("region", { name: "Selected product" });
    const quantity = detail.getByLabel("Quantity", { exact: true });
    const link = detail.getByRole("link", { name: "Enquire about this product" });
    await detail.getByRole("heading", { name: "Essential T-shirt" }).waitFor();
    assert.equal(await grid.getByRole("button").count(), 8);
    await page.getByText(/No payments accepted/i).waitFor();
    await checkLayout(page);
    if (width === 390 || width === 1440) await screenshot(page, "kiosk-" + width);
    for (const [category, names] of Object.entries(products)) {
      const categoryButton = nav.getByRole("button", { name: category, exact: true });
      await categoryButton.click();
      assert.equal(await categoryButton.getAttribute("aria-pressed"), "true");
      assert.equal(await grid.getByRole("button").count(), names.length);
      for (const name of names) {
        const button = grid.getByRole("button", { name: new RegExp(name) });
        await button.click();
        await detail.getByRole("heading", { name, exact: true }).waitFor();
        assert.equal(await button.getAttribute("aria-pressed"), "true");
        assert.equal(await quantity.inputValue(), "1");
      }
    }
    // The bag has no clothing size. Its enquiry must also omit size.
    assert.equal(await detail.getByLabel("Preferred size").count(), 0);
    const bagEnquiry = new URL(await link.getAttribute("href"), base);
    assert.equal(bagEnquiry.pathname, "/contact");
    assert.equal(bagEnquiry.searchParams.has("size"), false);

    await nav.getByRole("button", { name: "All", exact: true }).click();
    const hoodie = grid.getByRole("button", { name: /Signature Hoodie/ });
    await hoodie.focus();
    await hoodie.press("Space");
    await detail.getByRole("heading", { name: "Signature Hoodie" }).waitFor();
    await detail.getByLabel("Preferred size").selectOption({ label: "L" });
    const colour = detail.getByLabel("Preferred colour");
    for (const name of ["Black", "White", "Grey", "Blue"]) {
      await colour.selectOption({ label: name });
      const url = new URL(await link.getAttribute("href"), base);
      assert.equal(url.searchParams.get("colour"), name);
    }
    for (const invalid of ["", "0", "-2", "21", "1.5"]) {
      await quantity.fill(invalid);
      assert.equal(await link.count(), 0, `Enquiry accepts invalid quantity "${invalid}"`);
      assert.equal(await detail.getByRole("button", { name: /enquire/i }).isDisabled(), true);
    }
    for (const [value, expected] of [["1", "79.95"], ["20", "1,599.00"], ["3", "239.85"]]) {
      await quantity.fill(value);
      const subtotal = detail.getByText(/indicative subtotal/i);
      assert.ok((await subtotal.innerText()).includes("$" + expected), `Incorrect AUD subtotal at ${value} units`);
    }
    await checkLayout(page);
    const href = new URL(await link.getAttribute("href"), base);
    assert.equal(href.origin, base.origin);
    assert.equal(href.pathname, "/contact");
    for (const [key, expected] of Object.entries({ service: "activewear", item: "hoodie", size: "L", colour: "Blue", quantity: "3" })) {
      assert.equal(href.searchParams.get(key), expected);
    }
    await link.click();
    await page.waitForURL(url => url.pathname === "/contact" && url.searchParams.get("service") === "activewear");
    await page.getByRole("heading", { name: "Enquire about CQA Activewear" }).waitFor();
    const prefill = await page.getByRole("textbox", { name: "Product enquiry" }).inputValue();
    for (const part of ["Signature Hoodie", "Blue", "239.85", "AUD"]) assert.ok(prefill.includes(part), part);
    assert.match(prefill, /\bL\b/);
    assert.match(prefill, /\b3\b/);
    assert.doesNotMatch(prefill, /#[\da-f]{6}\b/i);
    assert.deepEqual(writes, [], "Selections must not create orders or contact messages");
    assert.deepEqual(failures, [], "JavaScript or asset errors");
    return { width, productsChecked: 8, categoriesChecked: 4, invalidQuantitiesChecked: 5, enquiry: "verified", appWrites: 0 };
  } finally {
    await context.close();
  }
}

try {
  for (const width of widths) {
    results.push(await verifyViewport(width));
    console.log("PASS Activewear kiosk", width + "px");
  }
  if (evidence) {
    await writeFile(join(evidence, "browser-results.json"), JSON.stringify({ base: base.origin, chromium: browser.version(), results }, null, 2) + "\n");
  }
} finally {
  await browser.close();
}
