import { isDigitalPurchaseSnapshot, resolvePurchasedDigitalAsset } from "@/lib/cqa-marketplace-assets";
import { NextResponse } from "next/server";
import { getPublicSupabaseClient } from "@/lib/cqa-marketplace";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

export const runtime = "nodejs";

const ORDER_PAGE_SIZE = 500;
const OFFER_BATCH_SIZE = 100;
const headers = { "Cache-Control": "private, no-store" };

export async function GET(req: Request) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || "");
  if (!match) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers });
  try {
    const { data, error } = await getPublicSupabaseClient().auth.getUser(match[1]);
    const user = data?.user;
    if (error || !user?.id || !user.email || !user.email_confirmed_at || user.is_anonymous)
      return NextResponse.json({ error: "Verified account required" }, { status: 401, headers });
    const admin = getCqaSupabaseAdmin();
    const products = [];
    for (let offset = 0; ; offset += ORDER_PAGE_SIZE) {
      const { data: orders, error: ordersError } = await admin.from("cqa_orders")
        .select("id,business_id,machine_id,offer_id,status,buyer_user_id,created_at,purchase_snapshot")
        .eq("status", "paid").eq("buyer_user_id", user.id)
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(offset, offset + ORDER_PAGE_SIZE - 1);
      if (ordersError) throw ordersError;
      if (!orders?.length) break;

      const validOrders = orders.filter(order => order.business_id && order.machine_id && order.offer_id);
      const purchases = validOrders.map(order => ({ order, binding: resolvePurchasedDigitalAsset(order), digital: isDigitalPurchaseSnapshot(order.purchase_snapshot) }));
      const offerIds = [...new Set(purchases.filter(purchase => purchase.binding === undefined && !purchase.digital).map(({ order }) => order.offer_id))];
      const offersById = new Map();
      for (let index = 0; index < offerIds.length; index += OFFER_BATCH_SIZE) {
        const batch = offerIds.slice(index, index + OFFER_BATCH_SIZE);
        const { data: offers, error: offerError } = await admin.from("cqa_offers")
          .select("id,business_id,machine_id,name,offer_type,fulfillment_type")
          .in("id", batch);
        if (offerError) throw offerError;
        for (const offer of offers || []) offersById.set(offer.id, offer);
      }

      for (const { order, binding, digital } of purchases) {
        if (binding !== undefined || digital) {
          const title = order.purchase_snapshot?.title;
          products.push({ orderId: order.id, title: typeof title === "string" && title.trim() && title.length <= 300 ? title : "Digital purchase", downloadable: Boolean(binding) });
          continue;
        }
        const offer = offersById.get(order.offer_id);
        if (!offer || offer.business_id !== order.business_id || offer.machine_id !== order.machine_id) continue;
        if (offer.offer_type !== "digital_product" && offer.fulfillment_type !== "digital") continue;
        products.push({ orderId: order.id, title: offer.name, downloadable: false });
      }

      if (orders.length < ORDER_PAGE_SIZE) break;
    }
    return NextResponse.json({ products }, { headers });
  } catch {
    return NextResponse.json({ error: "Library unavailable" }, { status: 503, headers });
  }
}
