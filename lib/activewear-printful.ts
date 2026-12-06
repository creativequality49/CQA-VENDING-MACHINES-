import "server-only";
import { z } from "zod";

const id = z.number().int().positive().safe();
const text = z.string().trim().min(1).max(240);
const mappingSchema = z.object({
  storeId: id, syncProductId: id, syncVariantId: id, catalogVariantId: id, sku: text,
});
export type PrintfulVariantMapping = z.infer<typeof mappingSchema>;

const decimalAmount = z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/);
function amountInCents(amount: string) {
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

const syncVariant = z.object({
  id, sync_product_id: id, variant_id: id, sku: z.string().nullable(),
  synced: z.literal(true), is_ignored: z.literal(false), availability_status: z.literal("active"),
  retail_price: decimalAmount, currency: z.literal("AUD"),
});
const addressSchema = z.object({
  address1: text, address2: text.optional(), city: text,
  state_code: z.string().trim().min(1).max(16).optional(), country_code: z.string().regex(/^[A-Z]{2}$/),
  zip: z.string().trim().min(1).max(24),
}).refine(address => !["AU", "CA", "US"].includes(address.country_code) || Boolean(address.state_code));
export type PrintfulShippingAddress = z.input<typeof addressSchema>;
const rate = z.object({
  id: text, name: text, rate: decimalAmount, currency: z.literal("AUD"),
  minDeliveryDays: z.number().int().nonnegative().optional(), maxDeliveryDays: z.number().int().nonnegative().optional(),
});
const shipment = z.object({
  id, carrier: z.string().max(128), tracking_number: z.string().max(160).nullish(),
  tracking_url: z.string().max(2048).nullish(),
});
const order = z.object({
  id, store: id, external_id: text,
  status: z.enum(["draft", "failed", "inreview", "pending", "canceled", "onhold", "inprocess", "partial", "fulfilled"]),
  shipments: z.array(shipment),
});

function trackingUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

/** Read-only store adapter. The only permitted POST calculates a shipping rate. */
export function createPrintfulAdapter(
  env: Record<string, string | undefined> = process.env,
  transport: typeof fetch = fetch,
) {
  const token = env.PRINTFUL_READ_TOKEN?.trim();
  const store = env.CQA_PRINTFUL_STORE_ID || "";
  if (!token || !/^[1-9]\d{0,14}$/.test(store)) throw new Error("Activewear supplier is not configured.");

  async function request(path: string, body?: object, allowMissing = false) {
    const response = await transport(`https://api.printful.com${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "X-PF-Store-Id": store, ...(body && { "Content-Type": "application/json" }) },
      ...(body && { body: JSON.stringify(body) }),
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
    });
    if (response.status === 404 && allowMissing) return null;
    if (!response.ok) throw new Error(`Activewear supplier request failed (HTTP ${response.status}).`);
    const envelope = z.object({ code: z.literal(200), result: z.unknown().nonoptional() }).parse(await response.json());
    return envelope.result;
  }

  async function verifyVariant(mapping: PrintfulVariantMapping) {
    const expected = mappingSchema.parse(mapping);
    if (String(expected.storeId) !== store) throw new Error("Activewear supplier store does not match.");
    const variant = syncVariant.parse(await request(`/store/variants/${expected.syncVariantId}`));
    if (variant.id !== expected.syncVariantId || variant.sync_product_id !== expected.syncProductId ||
        variant.variant_id !== expected.catalogVariantId || variant.sku !== expected.sku) {
      throw new Error("Activewear supplier variant does not match its approved mapping.");
    }
    const unitPriceCents = amountInCents(variant.retail_price);
    if (unitPriceCents < 1) throw new Error("Activewear variant has no retail price.");
    return { ...expected, unitPriceCents, currency: variant.currency };
  }

  async function quoteShipping(mapping: PrintfulVariantMapping, quantity: number, destination: PrintfulShippingAddress) {
    z.number().int().min(1).max(20).parse(quantity);
    const recipient = addressSchema.parse(destination);
    const variant = await verifyVariant(mapping);
    const rates = z.array(rate).parse(await request("/shipping/rates", {
      recipient, items: [{ variant_id: String(variant.catalogVariantId), quantity }], currency: "AUD",
    }));
    if (new Set(rates.map(r => r.id)).size !== rates.length) throw new Error("Ambiguous shipping rate.");
    return rates.map(r => ({
      id: r.id, name: r.name, amountCents: amountInCents(r.rate), currency: r.currency,
      minDeliveryDays: r.minDeliveryDays, maxDeliveryDays: r.maxDeliveryDays,
    }));
  }

  async function getOrder(externalId: string) {
    if (!/^[a-z0-9_-]{1,64}$/i.test(externalId)) throw new Error("Invalid physical order reference.");
    const data = await request(`/orders/@${encodeURIComponent(externalId)}`, undefined, true);
    if (data === null) return null;
    const result = order.parse(data);
    if (String(result.store) !== store || result.external_id !== externalId) throw new Error("Physical order binding mismatch.");
    return {
      id: result.id, externalId: result.external_id, status: result.status,
      shipments: result.shipments.map(s => ({
        id: s.id, carrier: s.carrier, trackingNumber: s.tracking_number || null, trackingUrl: trackingUrl(s.tracking_url),
      })),
    };
  }
  return { verifyVariant, quoteShipping, getOrder };
}
