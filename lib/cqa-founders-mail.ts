import "server-only";
import { findFoundingPackage } from "@/lib/cqa-founders-config";
import { getCqaSiteUrl } from "@/lib/cqa-site-url";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";
import { sendCqaTransactionalEmail } from "@/lib/cqa-transactional-email";

type Job = {
  id: string;
  notification_key: string;
  order_id: string | null;
  email: string;
  package_id: string;
  kind: "reserved" | "confirmed" | "onboarding" | "refunded";
  claim_token: string;
};

export async function sendFoundersMail(request: Request) {
  const dashboard = getCqaSiteUrl(request) + "/founders/dashboard";
  const db = getCqaSupabaseAdmin();
  const { data, error } = await db.rpc("cqa_founders_claim_mail", { p_limit: 25 });
  if (error) throw error;
  let sent = 0;
  let failed = 0;
  for (const job of data as Job[]) {
    try {
      const offer = findFoundingPackage(job.package_id);
      if (!offer) throw new Error("Founding package does not exist.");
      const messages = {
        reserved: ["Your CQA founding place is reserved", "Your free reservation is confirmed. You can track it from your member dashboard."],
        confirmed: ["CQA founding payment confirmed", offer.months
          ? "We received your preorder payment. Track the estimated delivery and prepare your machine draft from your member dashboard."
          : "We received your payment. Your verified kit download is available in your member dashboard."],
        onboarding: ["Your CQA founding machine is active", offer.assistedSetup
          ? "Your access has started. Visit your member dashboard to open your workspace and arrange assisted setup and your consultation."
          : "Your access has started. Visit your member dashboard to open your workspace and continue setup."],
        refunded: ["Your CQA founding refund was issued", "Your refund was issued to your original payment method. You can check its status in your member dashboard."],
      };
      const [subject, message] = messages[job.kind];
      const reference = job.order_id ? `\nOrder reference: ${job.order_id}` : "";
      await sendCqaTransactionalEmail(`founders/${job.notification_key}`, job.email, subject,
        `${offer.name}\n\n${message}${reference}\n\n${dashboard}`);
      const result = await db.from("cqa_founders_outbox").update({ sent_at: new Date().toISOString() })
        .eq("id", job.id).eq("claim_token", job.claim_token);
      if (result.error) throw result.error;
      sent++;
    } catch {
      failed++;
    }
  }
  return { sent, failed };
}
