import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const code = ts.transpileModule(readFileSync(new URL("../lib/activewear-printful.ts", import.meta.url), "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const exports = {};
new Function("exports", "require", code)(exports, name => name === "server-only" ? {} : require(name));
const { createPrintfulAdapter } = exports;

// Local contract fixtures only. Identifiers are never loaded as application data.
const env = { PRINTFUL_READ_TOKEN: "fixture-only", CQA_PRINTFUL_STORE_ID: "7" };
const mapping = { storeId: 7, syncProductId: 101, syncVariantId: 103, catalogVariantId: 105, sku: "fixture-tee-blue-s" };
const valid = { id: 103, sync_product_id: 101, variant_id: 105, sku: mapping.sku, synced: true,
  is_ignored: false, availability_status: "active", retail_price: "49.95", currency: "AUD" };
const address = { address1: "Fixture address", city: "Sydney", state_code: "NSW", country_code: "AU", zip: "2000" };
const fixtureOrder = { id: 201, external_id: "fixture-order", store: 7, status: "partial", shipments: [
  { id: 301, carrier: "test carrier", tracking_number: "test-tracking", tracking_url: "https://carrier.example.test/tracking" },
] };
function fixture(steps) {
  const calls = [];
  const adapter = createPrintfulAdapter(env, async (url, init) => {
    calls.push({ url, ...init });
    const next = steps[calls.length - 1];
    assert.ok(next, "unexpected provider call");
    return Response.json({ code: next.status || 200, result: next.result }, { status: next.status || 200 });
  });
  return { adapter, calls };
}

assert.throws(() => createPrintfulAdapter({}));
assert.throws(() => createPrintfulAdapter({ ...env, CQA_PRINTFUL_STORE_ID: "0007" }));
const invalid = fixture([]);
await assert.rejects(invalid.adapter.verifyVariant({ ...mapping, storeId: 8 }));
await assert.rejects(invalid.adapter.verifyVariant({ ...mapping, syncVariantId: 0 }));
for (const quantity of [0, 1.2, 21, NaN, "2"]) {
  await assert.rejects(invalid.adapter.quoteShipping(mapping, quantity, address));
}
await assert.rejects(invalid.adapter.quoteShipping(mapping, 1, { ...address, state_code: undefined }));
await assert.rejects(invalid.adapter.getOrder("../not-an-order"));
assert.equal(invalid.calls.length, 0);
for (const changed of [
  { id: 102 }, { sync_product_id: 102 }, { variant_id: 102 }, { sku: "changed" }, { synced: false },
  { is_ignored: true }, { availability_status: "out_of_stock" }, { availability_status: undefined },
  { retail_price: "0" }, { retail_price: "0.099" }, { currency: "USD" },
]) {
  const { adapter, calls } = fixture([{ result: { ...valid, ...changed } }]);
  await assert.rejects(adapter.quoteShipping(mapping, 2, address));
  assert.equal(calls.length, 1);
}
const validVariant = fixture([{ result: valid }]);
assert.deepEqual(await validVariant.adapter.verifyVariant(mapping), { ...mapping, unitPriceCents: 4995, currency: "AUD" });
const rate = { id: "STANDARD", name: "Standard", rate: "10.01", currency: "AUD", minDeliveryDays: 3, maxDeliveryDays: 5 };
const happy = fixture([{ result: valid }, { result: [rate] }]);
assert.deepEqual(await happy.adapter.quoteShipping(mapping, 2, { ...address, name: "Do not send to shipping estimator" }), [
  { id: "STANDARD", name: "Standard", amountCents: 1001, currency: "AUD", minDeliveryDays: 3, maxDeliveryDays: 5 },
]);
assert.deepEqual(happy.calls.map(c => [c.method, c.url]), [
  ["GET", "https://api.printful.com/store/variants/103"], ["POST", "https://api.printful.com/shipping/rates"],
]);
for (const call of happy.calls) {
  assert.equal(call.headers.Authorization, "Bearer fixture-only");
  assert.equal(call.headers["X-PF-Store-Id"], "7");
  assert.equal(call.cache, "no-store");
  assert.equal(call.redirect, "error");
  assert.ok(call.signal instanceof AbortSignal);
}
assert.deepEqual(JSON.parse(happy.calls[1].body), {
  recipient: address, items: [{ variant_id: "105", quantity: 2 }], currency: "AUD",
});
for (const bad of [[{ ...rate, currency: "USD" }], [rate, rate], [{ ...rate, rate: "-5" }]]) {
  await assert.rejects(fixture([{ result: valid }, { result: bad }]).adapter.quoteShipping(mapping, 1, address));
}
await assert.rejects(fixture([{ status: 503 }]).adapter.verifyVariant(mapping));
const tracking = fixture([{ result: fixtureOrder }]);
assert.deepEqual(await tracking.adapter.getOrder("fixture-order"), {
  id: 201, externalId: "fixture-order", status: "partial",
  shipments: [{ id: 301, carrier: "test carrier", trackingNumber: "test-tracking", trackingUrl: "https://carrier.example.test/tracking" }],
});
assert.equal(tracking.calls[0].url, "https://api.printful.com/orders/@fixture-order");
assert.equal(tracking.calls[0].method, "GET");
assert.equal(await fixture([{ status: 404 }]).adapter.getOrder("unsubmitted"), null);
for (const mismatch of [{ external_id: "different" }, { store: 8 }, { status: "unknown" }]) {
  await assert.rejects(fixture([{ result: { ...fixtureOrder, ...mismatch } }]).adapter.getOrder("fixture-order"));
}
const unsafeLink = { ...fixtureOrder, shipments: [{ ...fixtureOrder.shipments[0], tracking_url: "javascript:void(0)" }] };
assert.equal((await fixture([{ result: unsafeLink }]).adapter.getOrder("fixture-order")).shipments[0].trackingUrl, null);
assert.deepEqual(Object.keys(tracking.adapter).sort(), ["getOrder", "quoteShipping", "verifyVariant"]);
console.log("PASS mocked Printful variant verification, shipping arithmetic and tracking, including isolation and failure paths");
