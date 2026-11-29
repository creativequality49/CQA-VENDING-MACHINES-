import { foundersFailure, foundersResponse, loadFoundersPublic } from "@/lib/cqa-founders";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return foundersResponse(await loadFoundersPublic());
  } catch (error) {
    return foundersFailure(error);
  }
}
