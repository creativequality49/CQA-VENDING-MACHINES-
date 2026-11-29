import { foundersFailure, foundersOrderFields, foundersReservationFields, foundersResponse, foundersUser } from "@/lib/cqa-founders";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

export async function GET(request: Request) {
  try {
    const user = await foundersUser(request);
    const db = getCqaSupabaseAdmin();
    const [reservations, orders, delivered] = await Promise.all([
      db.from("cqa_founders_reservations").select(foundersReservationFields).eq("user_id", user.id).order("created_at", { ascending: false }),
      db.from("cqa_founders_orders").select(foundersOrderFields).eq("user_id", user.id).order("created_at", { ascending: false }),
      db.from("cqa_founders_orders").select("id,asset:cqa_founders_assets!inner(id,version,filename)").eq("user_id", user.id).eq("status", "delivered"),
    ]);
    if (reservations.error || orders.error || delivered.error) throw reservations.error || orders.error || delivered.error;
    const downloads = delivered.data.flatMap((order) => {
      const asset = Array.isArray(order.asset) ? order.asset[0] : order.asset;
      return asset ? [{ ...asset, order_id: order.id }] : [];
    });
    return foundersResponse({ reservations: reservations.data, orders: orders.data, downloads });
  } catch (error) {
    return foundersFailure(error);
  }
}
