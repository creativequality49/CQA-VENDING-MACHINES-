import { foundersFailure, foundersJson, foundersPackage, foundersResponse, foundersUser, FoundersError } from "@/lib/cqa-founders";
import { foundingDisclosureVersion } from "@/lib/cqa-founders-config";
import { createFoundersCheckout } from "@/lib/cqa-founders-stripe";

export async function POST(request: Request) {
  try {
    const user = await foundersUser(request);
    const body = await foundersJson(request);
    const offer = foundersPackage(body.packageId);
    if (body.acceptPreorder !== true || body.disclosureVersion !== foundingDisclosureVersion) {
      throw new FoundersError(400, "Review and accept the current purchase terms to continue.");
    }
    const estimate = typeof body.estimatedDelivery === "string" ? body.estimatedDelivery : "";
    if (offer.months && !/^\d{4}-\d{2}-\d{2}$/.test(estimate)) {
      throw new FoundersError(400, "Review the current delivery estimate to continue.");
    }
    return foundersResponse({ url: await createFoundersCheckout(request, user, offer, estimate) });
  } catch (error) {
    return foundersFailure(error);
  }
}
