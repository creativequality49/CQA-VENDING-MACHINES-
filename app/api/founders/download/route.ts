import {
  foundersBucket, foundersFailure, foundersId, foundersResponse, foundersUser, FoundersError, isFoundersKitStoragePrivate,
} from "@/lib/cqa-founders";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

export async function GET(request: Request) {
  try {
    const user = await foundersUser(request);
    const query = new URL(request.url).searchParams;
    const orderId = foundersId.safeParse(query.get("orderId"));
    const assetId = foundersId.safeParse(query.get("assetId"));
    if (!orderId.success || !assetId.success) throw new FoundersError(404, "Download unavailable.");
    const db = getCqaSupabaseAdmin();
    const { data: purchase, error } = await db.from("cqa_founders_orders")
      .select("id")
      .eq("id", orderId.data).eq("user_id", user.id)
      .eq("asset_id", assetId.data).eq("status", "delivered").maybeSingle();
    if (error) throw error;
    if (!purchase) throw new FoundersError(404, "Download unavailable.");
    if (!await isFoundersKitStoragePrivate()) throw new FoundersError(503, "Private delivery is temporarily unavailable.");
    const asset = await db.from("cqa_founders_assets").select("object_path,filename").eq("id", assetId.data)
      .lte("verified_at", new Date().toISOString()).single();
    if (asset.error) throw asset.error;
    const signed = await db.storage.from(foundersBucket).createSignedUrl(asset.data.object_path, 60, { download: asset.data.filename });
    if (signed.error) throw signed.error;
    return foundersResponse({ url: signed.data.signedUrl });
  } catch (error) {
    return foundersFailure(error);
  }
}
