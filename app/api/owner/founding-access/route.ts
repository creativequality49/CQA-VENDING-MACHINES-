import { NextResponse } from "next/server";
import { z } from "zod";
import { hasFoundingMachineAccess } from "@/lib/cqa-founders-machine-access";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";
import { requireCqaOwner } from "@/lib/cqa-owner-auth";

const headers = { "Cache-Control": "private, no-store" };
const query = z.object({ businessId: z.string().uuid(), machineId: z.string().uuid().nullable() });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const result = query.safeParse({ businessId: params.get("businessId"), machineId: params.get("machineId") });
  if (!result.success) return NextResponse.json({ error: "Choose a valid machine workspace." }, { status: 400, headers });
  try {
    const { business } = await requireCqaOwner(request, result.data.businessId);
    const active = await hasFoundingMachineAccess(business.id, result.data.machineId || undefined);
    if (!active) return NextResponse.json({ active, aiAvailable: false }, { headers });
    let allowanceQuery = getCqaSupabaseAdmin().from("cqa_founders_orders")
      .select("ai_allowance,ai_requests_used").eq("business_id", business.id).eq("status", "active")
      .gt("access_ends_at", new Date().toISOString());
    if (result.data.machineId) allowanceQuery = allowanceQuery.eq("machine_id", result.data.machineId);
    const { data, error } = await allowanceQuery;
    if (error) throw error;
    const aiAvailable = data.some((order) => order.ai_allowance > order.ai_requests_used);
    return NextResponse.json({ active, aiAvailable }, { headers });
  } catch (error) {
    const status = (error as { status?: number })?.status || 503;
    return NextResponse.json({ error: status === 401 ? "Sign in to check machine access." : "Machine access is unavailable." }, { status, headers });
  }
}
