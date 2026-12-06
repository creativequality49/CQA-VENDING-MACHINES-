import "server-only";
import { z } from "zod";

const variant = z.object({
  id: z.number().int().positive(), name: z.string(), synced: z.boolean(),
  currency: z.string(), retail_price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  availability_status: z.string().nullable().optional(),
});
const product = z.object({
  sync_product: z.object({ id: z.number().int(), name: z.string(), thumbnail_url: z.string().nullable() }),
  sync_variants: z.array(variant),
});
export async function readActivewearCatalogue() {
  const token = process.env.PRINTFUL_READ_TOKEN;
  const store = process.env.CQA_PRINTFUL_STORE_ID || "";
  const approved = [...new Set((process.env.CQA_ACTIVEWEAR_APPROVED_PRODUCTS || "").split(",").map(id => id.trim()).filter(Boolean))];
  if (!token || !/^\d+$/.test(store) || !approved.length || approved.length > 24 || approved.some(id => !/^\d{1,12}$/.test(id))) {
    return { status: "unconfigured" as const, products: [] };
  }
  try {
    const products = await Promise.all(approved.map(async id => {
      const response = await fetch("https://api.printful.com/store/products/" + id, {
        headers: { Authorization: "Bearer " + token, "X-PF-Store-Id": store },
        next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw new Error("Catalogue temporarily unavailable");
      const payload = product.parse((await response.json()).result);
      if (String(payload.sync_product.id) !== id) throw new Error("Product mismatch");
      const { name, thumbnail_url } = payload.sync_product;
      const image = thumbnail_url && /^https:\/\/(?:[a-z0-9-]+\.)*printful\.com\//i.test(thumbnail_url) ? thumbnail_url : null;
      return { id, name, image, variants: payload.sync_variants.filter(item => item.synced && item.currency.toUpperCase() === "AUD") };
    }));
    return { status: "ready" as const, products: products.filter(item => item.variants.length) };
  } catch {
    return { status: "unavailable" as const, products: [] };
  }
}
