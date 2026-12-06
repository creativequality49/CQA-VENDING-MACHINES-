import { NextResponse } from "next/server";
import { getPublicSupabaseClient } from "@/lib/cqa-marketplace";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") || "")?.[1];
  if (!token) return NextResponse.json({ error: "Sign in to continue." }, { status: 401, headers });

  try {
    const { data, error } = await getPublicSupabaseClient().auth.getUser(token);
    if (error || !data.user?.email_confirmed_at || data.user.is_anonymous) {
      return NextResponse.json({ error: "A verified account is required." }, { status: 401, headers });
    }
    if (data.user.app_metadata?.role !== "admin") {
      return NextResponse.json({ error: "Platform administrator access is required." }, { status: 403, headers });
    }

    const db = getCqaSupabaseAdmin();
    const metrics = {
      businesses: db.from("cqa_businesses").select("id", { count: "exact", head: true }),
      machines: db.from("cqa_machines").select("id", { count: "exact", head: true }).eq("status", "live"),
      offers: db.from("cqa_offers").select("id", { count: "exact", head: true }).eq("active", true),
      paidOrders: db.from("cqa_orders").select("id", { count: "exact", head: true }).eq("status", "paid"),
      fulfilment: db.from("cqa_order_workspaces").select("order_id", { count: "exact", head: true }).in("state", ["queued", "in_progress"]),
      subscriptions: db.from("cqa_plan_subscriptions").select("business_id", { count: "exact", head: true }).in("status", ["active", "trialing"]),
      aiRuns: db.from("cqa_ai_runs").select("id", { count: "exact", head: true }),
      automations: db.from("cqa_automation_runs").select("id", { count: "exact", head: true }),
    };
    const results = await Promise.all(Object.entries(metrics).map(async ([key, query]) => {
      const result = await query;
      return [key, result.error ? null : result.count] as const;
    }));
    return NextResponse.json({ metrics: Object.fromEntries(results) }, { headers });
  } catch {
    return NextResponse.json({ error: "Fleet data is temporarily unavailable." }, { status: 503, headers });
  }
}
