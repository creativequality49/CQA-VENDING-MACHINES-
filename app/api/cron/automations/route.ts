import { NextResponse } from "next/server";
import { reconcileFoundersCheckout } from "@/lib/cqa-founders-stripe";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";
import { sendFoundersMail } from "@/lib/cqa-founders-mail";
import { resumeDueAutomationRuns } from "@/lib/cqa-automation-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const querySecret = new URL(req.url).searchParams.get("secret") || "";
  const supplied = bearer || querySecret;
  if (!process.env.CRON_SECRET || supplied !== process.env.CRON_SECRET) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [results, foundersMail, foundersCheckout, foundersUnpublished] = await Promise.all([
      resumeDueAutomationRuns(25),
      sendFoundersMail(req).catch(() => ({ unavailable: true })),
      reconcileFoundersCheckout().catch(() => ({ unavailable: true })),
      (async () => {
        const { data, error } = await getCqaSupabaseAdmin().rpc("cqa_founders_unpublish_ended");
        return error ? null : data;
      })().catch(() => null),
    ]);
    return NextResponse.json({ ok: true, processed: results.length, results, foundersMail, foundersCheckout, foundersUnpublished });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Automation cron failed." }, { status: 500 });
  }
}
