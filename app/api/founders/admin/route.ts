import { z } from "zod";
import {
  foundersFailure, foundersId, foundersJson, foundersOrderFields, foundersReservationFields,
  foundersResponse, foundersUser, FoundersError,
} from "@/lib/cqa-founders";
import { requestFoundersRefund } from "@/lib/cqa-founders-stripe";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), orderId: foundersId }),
  z.object({ action: z.literal("activate"), orderId: foundersId, machineId: foundersId }),
  z.object({ action: z.literal("refund"), orderId: foundersId }),
  z.object({ action: z.literal("note"), orderId: foundersId, note: z.string().trim().max(2000), deliveryDate: z.iso.date().optional() }),
  z.object({ action: z.literal("cancel-reservation"), reservationId: foundersId }),
]);

function totals(row?: { gross_cents: number; refunded_cents: number }) {
  const grossCents = Number(row?.gross_cents ?? 0);
  const refundedCents = Number(row?.refunded_cents ?? 0);
  return { grossCents, refundedCents, netCents: grossCents - refundedCents };
}

export async function GET(request: Request) {
  try {
    await foundersUser(request, true);
    const db = getCqaSupabaseAdmin();
    const [reservations, orders, revenue] = await Promise.all([
      db.from("cqa_founders_reservations").select(`${foundersReservationFields},email`).order("created_at", { ascending: false }).limit(200),
      db.from("cqa_founders_orders").select(`${foundersOrderFields},email,user_id`).order("created_at", { ascending: false }).limit(200),
      db.rpc("cqa_founders_revenue"),
    ]);
    if (reservations.error || orders.error || revenue.error) throw reservations.error || orders.error || revenue.error;
    const provisioningOwners = [...new Set(orders.data.filter((order) => order.status === "provisioning").map((order) => order.user_id))];
    const businesses = provisioningOwners.length
      ? await db.from("cqa_businesses").select("owner_id,cqa_machines(id,slug,title,status)").in("owner_id", provisioningOwners)
      : { data: [], error: null };
    if (businesses.error) throw businesses.error;
    const rows = revenue.data as Array<{ mode: string; gross_cents: number; refunded_cents: number }>;
    return foundersResponse({
      reservations: reservations.data,
      orders: orders.data.map(({ user_id, ...order }) => ({
        ...order,
        machine_candidates: businesses.data.filter((business) => business.owner_id === user_id)
          .flatMap((business) => business.cqa_machines).filter((machine) => ["draft", "review", "live"].includes(machine.status))
          .map(({ id, slug, title }) => ({ id, slug, title })),
      })),
      revenue: totals(rows.find((row) => row.mode === "live")),
      testRevenue: totals(rows.find((row) => row.mode === "test")),
    });
  } catch (error) {
    return foundersFailure(error);
  }
}

export async function POST(request: Request) {
  try {
    await foundersUser(request, true);
    const parsed = actionSchema.safeParse(await foundersJson(request));
    if (!parsed.success) throw new FoundersError(400, "Check the order details and try again.");
    const input = parsed.data;
    const db = getCqaSupabaseAdmin();
    if (input.action === "refund") {
      await requestFoundersRefund(input.orderId);
      return foundersResponse({ ok: true });
    }
    const { error } = input.action === "cancel-reservation"
      ? await db.rpc("cqa_founders_cancel_reservation", { p_reservation_id: input.reservationId })
      : await db.rpc("cqa_founders_work_order", {
        p_order_id: input.orderId,
        p_action: input.action,
        ...(input.action === "activate" ? { p_machine_id: input.machineId } : {}),
        ...(input.action === "note" ? { p_note: input.note, p_delivery_date: input.deliveryDate } : {}),
      });
    if (error) {
      if (error.code === "P0001" || error.code === "22023") throw new FoundersError(409, error.message);
      if (error.code === "23505") throw new FoundersError(409, "This machine is already attached to a founding order.");
      throw error;
    }
    return foundersResponse({ ok: true });
  } catch (error) {
    return foundersFailure(error);
  }
}
