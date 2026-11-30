import "server-only";
import { getAuthenticatedSupabaseClient, getPublicSupabaseClient } from "@/lib/cqa-marketplace";

export async function requireCqaOwner(req: Request, businessId?: string) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) throw Object.assign(new Error("Authentication required."), { status: 401 });

  const authClient = getPublicSupabaseClient();
  const { data, error } = await authClient.auth.getUser(token);
  const user = data.user;
  if (error || !user) throw Object.assign(new Error("Your login session is no longer valid."), { status: 401 });

  const ownerClient = getAuthenticatedSupabaseClient(token);
  let query = ownerClient.from("cqa_businesses").select("id,name,slug,category,description,location_text,plan,status,owner_id,logo_url");
  if (businessId) query = query.eq("id", businessId);
  query = query.eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1);

  const { data: businesses, error: businessError } = await query;
  if (businessError) throw Object.assign(new Error("Unable to load the business workspace."), { status: 500 });

  const business = businesses?.[0] || null;
  if (!business) throw Object.assign(new Error("Business not found or not owned by this account."), { status: 403 });

  // Keep the legacy "admin" property name so existing owner routes continue to work.
  // It is intentionally an owner-scoped RLS client, not a service-role client.
  return { user, business, admin: ownerClient, token };
}
