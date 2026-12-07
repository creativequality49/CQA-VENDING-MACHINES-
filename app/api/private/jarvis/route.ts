import { NextResponse } from "next/server";
import { getPublicSupabaseClient } from "@/lib/cqa-marketplace";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const deny = () => NextResponse.json({ error: "Not found" }, { status: 404, headers });
  const founder = process.env.CQA_JARVIS_FOUNDER_USER_ID?.trim();
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") || "")?.[1];
  if (!founder || !token) return deny();
  try {
    const { data, error } = await getPublicSupabaseClient().auth.getUser(token);
    if (error || !data.user || data.user.id !== founder) return deny();
    return NextResponse.json({ url: "https://jarvis-workspace-002-staging.rootcause669.workers.dev/chat" }, { headers });
  } catch { return deny(); }
}
