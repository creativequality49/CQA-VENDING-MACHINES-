import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCqaOwner } from "@/lib/cqa-owner-auth";
import { canUseCqaWorker } from "@/lib/cqa-worker-access";
import { runCqaAgent } from "@/lib/cqa-ai-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  businessId: z.string().uuid(),
  agentKey: z.enum([
    "business_manager",
    "marketing",
    "product",
    "support",
    "accounts",
    "compliance",
    "builder"
  ]),
  task: z.string().min(2).max(8000),
  additionalContext: z.record(z.string(), z.unknown()).optional()
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const { user, admin, business } = await requireCqaOwner(req, body.businessId);
    const plan = await admin.from("cqa_plan_subscriptions").select("plan,status").eq("business_id", business.id).maybeSingle();
    if (plan.error) throw new Error("Billing lookup failed");
    const worker = ({ marketing: "marketing", product: "sales", support: "receptionist" } as Record<string, string | undefined>)[body.agentKey];
    const subscription = worker ? await admin.from("cqa_worker_subscriptions").select("status")
      .eq("business_id", business.id).eq("worker_id", worker).maybeSingle() : null;
    if (subscription?.error) throw new Error("Worker lookup failed");
    const allowed = worker ? canUseCqaWorker(plan.data?.plan, plan.data?.status, worker, subscription?.data?.status)
      : ["pro", "elite"].includes(plan.data?.plan) && ["active", "trialing"].includes(plan.data?.status);
    if (!allowed) return NextResponse.json({ error: "An eligible active subscription is required." }, { status: 403 });

    const result = await runCqaAgent({
      businessId: body.businessId,
      userId: user.id,
      agentKey: body.agentKey,
      task: body.task,
      additionalContext: body.additionalContext,
      metadata: { source: "api" }
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Invalid AI request." },
        { status: 400 }
      );
    }
    const status =
      typeof error === "object" &&
      error &&
      "status" in error &&
      typeof (error as { status?: unknown }).status === "number"
        ? Number((error as { status: number }).status)
        : 500;
    return NextResponse.json(
      { error: status === 500 ? "Unable to run CQA AI." : error instanceof Error ? error.message : "Request failed." },
      { status }
    );
  }
}
