import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

type AllowanceKind = "ai_requests" | "storage_bytes";

function migrationPending(code: string | undefined) {
  return code === "PGRST202";
}

/** Only a current grant for this machine can substitute for a recurring plan. */
export async function hasFoundingMachineAccess(
  businessId: string,
  machineId?: string,
  admin: SupabaseClient = getCqaSupabaseAdmin()
) {
  const { data, error } = await admin.rpc("cqa_founders_machine_access", {
    p_business_id: businessId,
    p_machine_id: machineId || null,
  });
  if (error) {
    if (migrationPending(error.code)) return false;
    throw error;
  }
  return data === true;
}

/** Meter founding-only usage while preserving existing non-founding workspaces. */
export async function consumeFoundingMachineAllowance(
  businessId: string,
  kind: AllowanceKind,
  amount: number,
  machineId?: string,
  admin: SupabaseClient = getCqaSupabaseAdmin()
): Promise<string | null> {
  const { data, error } = await admin.rpc("cqa_founders_consume_allowance", {
    p_business_id: businessId,
    p_machine_id: machineId || null,
    p_kind: kind,
    p_amount: amount,
  });
  if (error) {
    if (migrationPending(error.code)) return null;
    throw error;
  }
  if (data === "legacy") return null;
  if (data === "inactive") throw Object.assign(new Error("The founding access period for this machine has ended."), { status: 403 });
  if (data === "exhausted") {
    const message = kind === "ai_requests" ? "The founding AI request allowance has been used." : "This file exceeds the remaining founding storage allowance.";
    throw Object.assign(new Error(message), { status: 409 });
  }
  if (typeof data === "string" && data.startsWith("founder:")) return data.slice("founder:".length);
  throw new Error("Founding allowance could not be confirmed.");
}

export async function restoreFoundingStorageAllowance(
  admin: SupabaseClient,
  entitlementId: string,
  bytes: number
) {
  const { error } = await admin.rpc("cqa_founders_restore_storage", {
    p_entitlement_id: entitlementId,
    p_amount: bytes,
  });
  if (error) throw error;
}
