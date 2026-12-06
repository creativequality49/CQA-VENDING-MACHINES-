import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatPreviewPrice, previewColours, previewEnquiryMessage, previewEnquiryUrl,
  previewProducts, previewQuantity, previewSizes,
} from "../lib/cqa-activewear-preview";

test("the preview accepts whole quantities from 1 to 20", () => {
  for (let i = 1; i <= 20; i++) assert.equal(previewQuantity(String(i)), i);
  for (const invalid of [null, "", " ", "1.2", "2.0", "2e1", "-1", "0", "21", "01", "Infinity", "2abc"]) {
    assert.equal(previewQuantity(invalid), null);
  }
});

test("all catalogue selections survive the enquiry link in readable form using integer-cent prices", () => {
  for (const product of previewProducts) {
    for (const { name } of previewColours) {
      for (const size of previewSizes) {
        const url = new URL(previewEnquiryUrl(product, name, size, 13), "https://example.test");
        assert.equal(url.pathname, "/contact");
        const message = previewEnquiryMessage(url.searchParams);
        assert.ok(message.includes(product.name) && message.includes("Quantity: 13"));
        assert.ok(message.includes("Preferred colour: " + name));
        assert.ok(message.includes(formatPreviewPrice(product.priceCents * 13) + " AUD"));
        assert.doesNotMatch(message, /#[a-f\d]{6}/i);
        assert.equal(url.searchParams.has("size"), product.category !== "Accessories");
        assert.equal(message.includes("Preferred size: " + size), product.category !== "Accessories");
      }
    }
  }
  assert.equal(formatPreviewPrice(3995 * 13), "$519.35");
});

test("contact discards invalid selections and derives its subtotal from the preview catalogue", () => {
  const valid = new URL(previewEnquiryUrl(previewProducts[0], "White", "M", 2), "https://example.test");
  for (const [key, value] of [["item", "absent"], ["colour", "#ffffff"], ["size", "9XL"], ["quantity", "2.5"], ["service", "support"]]) {
    const params = new URLSearchParams(valid.search);
    params.set(key, value);
    assert.equal(previewEnquiryMessage(params), "");
  }
  valid.searchParams.set("price", "1");
  assert.match(previewEnquiryMessage(valid.searchParams), /\$79\.90 AUD/);
});
