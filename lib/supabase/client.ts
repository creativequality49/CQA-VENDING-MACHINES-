import "server-only";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

let client: ReturnType<typeof getCqaSupabaseAdmin> | undefined;

export function getWebhookDatabase() {
  return client ??= getCqaSupabaseAdmin();
}
