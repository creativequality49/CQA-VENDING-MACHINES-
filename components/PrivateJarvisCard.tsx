"use client";
import { useEffect, useState } from "react";
import { getBrowserSupabaseClient } from "@/lib/cqa-marketplace";

export function PrivateJarvisCard({ userId }: { userId: string }) {
  const [access, setAccess] = useState<{ userId: string; url: string } | null>(null);
  useEffect(() => {
    let active = true;
    const supabase = getBrowserSupabaseClient();
    async function check() {
      if (active) setAccess(null);
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user.id !== userId) return;
        const response = await fetch("/api/private/jarvis", { cache: "no-store", headers: { Authorization: `Bearer ${data.session.access_token}` } });
        if (!response.ok) return;
        const result = await response.json();
        if (active && typeof result.url === "string") setAccess({ userId, url: result.url });
      } catch { /* Fail closed. */ }
    }
    void check();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setAccess(null);
        active = false;
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [userId]);
  if (!access || access.userId !== userId) return null;
  return <section className="glass-card" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
    <span className="eyebrow">PRIVATE FOUNDER WORKSPACE</span>
    <h2>Jarvis AI Command Centre</h2>
    <p className="small">Workspace 002 — your private AI operations assistant. Jarvis requires its own authentication.</p>
    <a className="button primary" href={access.url} target="_blank" rel="noopener noreferrer">Open Jarvis ↗</a>
  </section>;
}
