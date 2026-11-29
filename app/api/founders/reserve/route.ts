import { foundersFailure, foundersJson, foundersPackage, foundersResponse, foundersUser, FoundersError } from "@/lib/cqa-founders";
import { getCqaSupabaseAdmin } from "@/lib/cqa-supabase-admin";

export async function POST(request: Request) {
  try {
    const user = await foundersUser(request);
    const body = await foundersJson(request);
    const offer = foundersPackage(body.packageId);
    if (offer.places === null) throw new FoundersError(400, "Choose a founding machine package.");
    const { error } = await getCqaSupabaseAdmin().rpc("cqa_founders_reserve", {
      p_package_id: offer.id, p_user_id: user.id, p_email: user.email,
    });
    if (error) {
      if (error.code === "P0001") throw new FoundersError(409, error.message);
      throw error;
    }
    return foundersResponse({ ok: true });
  } catch (error) {
    return foundersFailure(error);
  }
}
