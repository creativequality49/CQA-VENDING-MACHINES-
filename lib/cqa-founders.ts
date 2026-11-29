import "server-only";
import { z } from "zod";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";
import { getPublicSupabaseClient } from "@/lib/cqa-marketplace";
import { isCqaDigitalCheckoutAllowed, isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";
import { foundingPackages, findFoundingPackage } from "@/lib/cqa-founders-config";

export const foundersBucket = "cqa-founders-private";
export const foundersOrderFields = "id,package_id,status,amount_cents,refunded_cents,estimated_delivery,activated_at,access_ends_at,machine_id,machine_slug,ai_allowance,storage_allowance_bytes,created_at,support_note,mode";
export const foundersReservationFields = "id,package_id,status,created_at";
export const foundersReadinessFields = "checkout_verified_at,fulfilment_verified_at,downloads_verified_at,refunds_verified_at,delivery_verified_at";
export const foundersId = z.string().uuid();

export class FoundersError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function foundersUser(request: Request, requireAdmin = false) {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") || "")?.[1];
  if (!token) throw new FoundersError(401, "Sign in to continue.");
  const { data, error } = await getPublicSupabaseClient().auth.getUser(token);
  const user = data.user;
  if (error || !user?.id || !user.email || !user.email_confirmed_at) {
    throw new FoundersError(401, "Sign in with a verified email to continue.");
  }
  if (requireAdmin) {
    const adminIds = process.env.CQA_FOUNDERS_ADMIN_USER_IDS?.split(",").map((id) => id.trim());
    if (user.app_metadata?.role !== "admin" || !adminIds?.includes(user.id)) {
      throw new FoundersError(403, "Founders admin access is required.");
    }
  }
  return { id: user.id, email: user.email };
}

export function foundersCheckoutMode() {
  const mode = process.env.CQA_FOUNDERS_CHECKOUT_MODE;
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (!isNewCqaCheckoutAllowed() || !/^pmc_[A-Za-z0-9]+$/.test(foundersPaymentConfiguration() || "")) return null;
  if (mode === "test" && /^(?:sk|rk|rkcs)_test_/.test(key)) return "test";
  if (mode === "live" && /^(?:sk|rk|rkcs)_live_/.test(key)) return "live";
  return null;
}

export function foundersPaymentConfiguration() {
  return process.env.CQA_FOUNDERS_PAYMENT_METHOD_CONFIGURATION_ID;
}

export async function isFoundersKitStoragePrivate() {
  const { data, error } = await getCqaSupabaseAdmin().storage.getBucket(foundersBucket);
  return !error && data?.public === false;
}

function campaignUrl() {
  try {
    const url = new URL(process.env.CQA_FOUNDERS_KICKSTARTER_URL || "");
    if (url.protocol === "https:" && ["www.kickstarter.com", "kickstarter.com"].includes(url.hostname) &&
      !url.port && !url.username && !url.password && /^\/projects\/[^/]+\/[^/]+/.test(url.pathname)) return url.href;
  } catch {
    return null;
  }
  return null;
}

export async function loadFoundersPublic() {
  const db = getCqaSupabaseAdmin();
  const mode = foundersCheckoutMode();
  const [packages, availability, readiness, asset] = await Promise.all([
    db.from("cqa_founders_packages").select("id,amount_cents,access_months,capacity,estimated_delivery,ai_allowance,storage_allowance_bytes"),
    db.rpc("cqa_founders_availability"),
    mode ? db.from("cqa_founders_readiness").select(foundersReadinessFields).eq("mode", mode).maybeSingle() : null,
    mode && isCqaDigitalCheckoutAllowed()
      ? db.from("cqa_founders_assets").select("object_path").eq("enabled", true).lte("verified_at", new Date().toISOString()).maybeSingle() : null
  ]);
  if (packages.error || availability.error || readiness?.error || asset?.error) throw new Error("Founders catalog unavailable.");
  const ready = readiness?.data && Object.values(readiness.data).every((verified) => typeof verified === "string" && Date.parse(verified) <= Date.now());
  const today = new Date().toISOString().slice(0, 10);
  const kitObject = asset?.data && await isFoundersKitStoragePrivate()
    ? await db.storage.from(foundersBucket).info(asset.data.object_path)
    : null;
  const kitReady = Boolean(kitObject?.data && !kitObject.error);
  return {
    kickstarterUrl: campaignUrl(),
    packages: foundingPackages.map((offer) => {
      const entry = packages.data.find((item) => item.id === offer.id);
      const slots = (availability.data as { package_id: string; available: number | null }[]).find((item) => item.package_id === offer.id);
      const estimatedDelivery = entry?.estimated_delivery || (offer.id === "launch-kit" ? today : null);
      const configured = offer.amountCents === entry?.amount_cents && offer.months === entry.access_months && offer.places === entry.capacity;
      const deliveryReady = offer.id === "launch-kit" ? kitReady : estimatedDelivery && estimatedDelivery >= today &&
        entry?.ai_allowance != null && entry?.storage_allowance_bytes != null;
      return {
        id: offer.id,
        estimatedDelivery,
        available: slots?.available ?? null,
        checkoutEnabled: Boolean(ready && configured && estimatedDelivery && deliveryReady)
      };
    })
  };
}

export async function foundersJson(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new FoundersError(400, "Invalid request.");
  return body as Record<string, unknown>;
}

export function foundersPackage(id: unknown) {
  const offer = findFoundingPackage(id);
  if (!offer) throw new FoundersError(400, "Choose a founding package.");
  return offer;
}

export function foundersResponse(value: unknown) {
  return Response.json(value, { headers: { "Cache-Control": "no-store" } });
}

export function foundersFailure(error: unknown) {
  if (error instanceof FoundersError) return Response.json({ error: error.message }, {
    status: error.status,
    headers: { "Cache-Control": "no-store" }
  });
  console.error("[cqa-founders] request failed", error instanceof Error ? error.name : "database or provider failure");
  return Response.json({ error: "The founders program is temporarily unavailable. Please try again." }, {
    status: 503,
    headers: { "Cache-Control": "no-store" }
  });
}
