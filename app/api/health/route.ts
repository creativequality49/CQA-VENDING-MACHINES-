import { getCqaPreviewIsolationDiagnostics } from "@/lib/cqa-preview-isolation";
import { getStripeKeyConfigurationStatus } from "@/lib/stripe";
import { getCqaChatProvider, getCqaEmbeddingProvider } from "@/lib/cqa-ai-provider";
import { NextResponse } from "next/server";
import { getPublicSupabaseClient } from "@/lib/cqa-marketplace";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";
import { requireCqaSupabaseUrl } from "@/lib/cqa-supabase-config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ComponentStatus = "ok" | "missing" | "error";

function configured(value: string | undefined): ComponentStatus {
  return value?.trim() ? "ok" : "missing";
}

export async function GET() {
  let database: ComponentStatus = "missing";
  let legacyServiceRole: ComponentStatus = "missing";
  let stripeWebhookEdge: ComponentStatus = "missing";
  let commerceSchema: ComponentStatus = "missing";
  let customerFulfillmentSchema: ComponentStatus = "missing";
  let merchantFulfillmentSchema: ComponentStatus = "missing";

  try {
    const publicClient = getPublicSupabaseClient();
    const { error } = await publicClient.from("cqa_businesses").select("id").limit(0);
    database = error ? "error" : "ok";
  } catch {
    database = "error";
  }

  try {
    const admin = getCqaSupabaseAdmin();
    const { error } = await admin.from("cqa_businesses").select("id").limit(0);
    legacyServiceRole = error ? "error" : "ok";
    if (!error) {
      // Validate required columns without retrieving customer, shipping or asset
      // records. Each module stays independently degraded if a probe fails.
      const probeSchema = async (tables: Array<[string, string]>): Promise<ComponentStatus> => {
        try {
          const checks = await Promise.all(tables.map(([table, columns]) => admin.from(table).select(columns).limit(0)));
          return checks.some(check => check.error) ? "error" : "ok";
        } catch {
          return "error";
        }
      };
      [commerceSchema, customerFulfillmentSchema, merchantFulfillmentSchema] = await Promise.all([
        probeSchema([
          ["cqa_orders", "id,stripe_checkout_session_id,status,amount_cents,currency"],
          ["cqa_plan_subscriptions", "business_id,stripe_subscription_id,status"],
          ["cqa_stripe_webhook_events", "event_id,status,processed_at,last_error"],
        ]),
        probeSchema([
          ["cqa_orders", "id,business_id,machine_id,offer_id,customer_user_id,buyer_user_id,purchase_snapshot,created_at"],
          ["cqa_order_workspaces", "order_id,business_id,state,intake,delivery_message,asset_key,asset_name,asset_size,asset_type,revision,created_at,updated_at"],
          ["cqa_order_events", "id,order_id,actor_user_id,actor_role,kind,message,created_at"],
        ]),
        probeSchema([
          ["cqa_offers", "id,business_id,machine_id,offer_type,fulfillment_type,fulfillment_config,inventory_tracking,inventory_quantity,product_revision"],
          ["cqa_inventory_reservations", "id,idempotency_key,business_id,machine_id,offer_id,buyer_user_id,quantity,inventory_tracked,offer_snapshot,state,stripe_checkout_session_id,order_id,expires_at,created_at,updated_at"],
          ["cqa_product_fulfillment_jobs", "id,order_id,business_id,kind,state,created_at,updated_at"],
          ["cqa_order_shipments", "order_id,business_id,state,shipping_address,carrier,tracking_number,tracking_url,revision,shipped_at,delivered_at,created_at,updated_at"],
        ]),
      ]);
    }
  } catch {
    legacyServiceRole = "missing";
  }

  try {
    const supabaseUrl = requireCqaSupabaseUrl(
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
    );
    const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/functions/v1/cqa-stripe-webhook`, {
      method: "GET",
      cache: "no-store"
    });
    stripeWebhookEdge = response.status === 405 ? "ok" : "error";
  } catch {
    stripeWebhookEdge = "error";
  }

  const stripe = getStripeKeyConfigurationStatus();
  const ai: ComponentStatus = (await getCqaChatProvider()) ? "ok" : "missing";
  const embeddings: ComponentStatus = (await getCqaEmbeddingProvider()) ? "ok" : "missing";
  const email = configured(process.env.RESEND_API_KEY);
  const emailSender = configured(process.env.CQA_AUTOMATION_FROM_EMAIL || process.env.CQA_EMAIL_FROM);
  const platformWebhookSecret = configured(process.env.STRIPE_WEBHOOK_SECRET);
  const connectWebhookSecret = configured(process.env.STRIPE_CONNECT_WEBHOOK_SECRET);
  const privateStorage: ComponentStatus = [
    process.env.R2_ACCOUNT_ID, process.env.R2_ACCESS_KEY_ID,
    process.env.R2_SECRET_ACCESS_KEY, process.env.R2_BUCKET,
  ].every(value => configured(value) === "ok") ? "ok" : "missing";

  const commerceReady =
    database === "ok" &&
    stripe === "ok" &&
    legacyServiceRole === "ok" &&
    commerceSchema === "ok" &&
    platformWebhookSecret === "ok" &&
    connectWebhookSecret === "ok";

  // Keep commerceReady compatible with its existing core-payment definition;
  // module flags make incomplete customer/merchant delivery visible separately.
  const customerFulfillmentConfigurationReady = commerceReady && email === "ok" && emailSender === "ok" && customerFulfillmentSchema === "ok";
  const merchantFulfillmentConfigurationReady = customerFulfillmentConfigurationReady && merchantFulfillmentSchema === "ok";
  const privateDeliveryConfigurationReady = merchantFulfillmentConfigurationReady && privateStorage === "ok";
  const launchConfigurationReady = privateDeliveryConfigurationReady;

  const aiWorkforceReady =
    database === "ok" &&
    legacyServiceRole === "ok" &&
    ai === "ok";

  const previewIsolation = process.env.VERCEL_ENV === "preview"
    ? await getCqaPreviewIsolationDiagnostics({ ...process.env, NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL })
    : undefined;

  return NextResponse.json(
    {
      status: launchConfigurationReady ? "ok" : "degraded",
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
      database,
      stripe,
      stripeWebhookEdge,
      legacyServiceRole,
      commerceSchema,
      customerFulfillmentSchema,
      merchantFulfillmentSchema,
      privateStorage,
      ai,
      embeddings,
      email,
      emailSender,
      platformWebhookSecret,
      connectWebhookSecret,
      launchConfigurationReady,
      commerceReady,
      aiWorkforceReady,
      customerFulfillmentConfigurationReady,
      merchantFulfillmentConfigurationReady,
      privateDeliveryConfigurationReady,
      configurationOnly: true,
      verificationScope: "Configuration and schema checks only; does not verify signup, provider access, payment, email or private-file delivery.",
      ...(previewIsolation ? { previewIsolation } : {})
    },
    {
      status: launchConfigurationReady ? 200 : 503,
      headers: { "Cache-Control": "no-store" }
    }
  );
}
