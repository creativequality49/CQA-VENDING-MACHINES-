import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveMarketplaceDownload } from "@/lib/cqa-marketplace-delivery";

export const runtime = "nodejs";
const orderSchema = z.string().uuid();
const headers = { "Cache-Control": "private, no-store" };

export async function GET(req: Request) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") || "");
  if (!match) return NextResponse.json({ error: "Authentication required" }, { status: 401, headers });
  const orderId = new URL(req.url).searchParams.get("orderId");
  if (!orderId || !orderSchema.safeParse(orderId).success)
    return NextResponse.json({ error: "Invalid order reference" }, { status: 400, headers });
  try {
    const result = await resolveMarketplaceDownload(match[1], orderId);
    if (result.status !== 200)
      return NextResponse.json({ error: result.status === 401 ? "Authentication required" :
        result.status === 409 ? "The purchased file version needs confirmation" : "Order not found" }, { status: result.status, headers });
    return NextResponse.json({ url: result.url, expiresIn: result.expiresIn }, { headers });
  } catch {
    return NextResponse.json({ error: "Download unavailable" }, { status: 503, headers });
  }
}
