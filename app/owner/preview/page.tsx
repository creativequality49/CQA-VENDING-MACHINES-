"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { machineAppearance } from "@/lib/cqa-machine-appearance";
import { formatAud, getBrowserSupabaseClient } from "@/lib/cqa-marketplace";

type Preview = { business: { name: string; logo_url?: string | null }; machine: { title: string; subtitle: string | null; hero_image_url: string | null; customization: Record<string, unknown> | null } | null; offers: { id: string; name: string; price_cents: number | null; active: boolean; image_url: string | null }[] };

export default function OwnerPreviewPage() {
  const supabase = useMemo(() => getBrowserSupabaseClient(), []);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let disposed = false;
    async function load() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) { window.location.assign("/login?next=/owner/preview"); return; }
        const response = await fetch("/api/owner/setup", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Preview could not load.");
        if (!disposed) setPreview(result);
      } catch (e) { if (!disposed) setError(e instanceof Error ? e.message : "Preview could not load."); }
    }
    void load();
    return () => { disposed = true; };
  }, [supabase]);
  const appearance = machineAppearance(preview?.machine?.customization);
  return <main className="container" style={{ ...appearance.styles, paddingTop: "2rem", paddingBottom: "4rem" }}>
    <p className="small">Private draft preview · payments are disabled here. Review your offers before publishing.</p>
    <Link href="/owner/setup" className="button ghost">Back to setup</Link>
    {error ? <p role="alert">{error}</p> : !preview ? <p>Loading your draft…</p> : <>
      <section className="glass-card cqa-custom-cabinet machine-private-preview" style={{ padding: "2rem", margin: "1rem 0" }}>
        {preview.machine?.hero_image_url ? <Image src={preview.machine.hero_image_url} width={1200} height={360} alt="" unoptimized style={{ width: "100%", height: "auto", maxHeight: 360, objectFit: "cover" }} /> : null}
        {preview.business.logo_url && <Image className="machine-brand-logo" src={preview.business.logo_url} width={56} height={56} alt="" unoptimized />}
        <span className="eyebrow">{preview.business.name}</span><h1>{appearance.headline || preview.machine?.title || preview.business.name}</h1><p>{appearance.subheadline || preview.machine?.subtitle}</p>
      </section>
      <section className="grid grid-3 machine-private-offers" data-offer-layout={appearance.layout} aria-label="Draft machine offers">{preview.offers.map((offer) => <article key={offer.id} className="glass-card" style={{ padding: "1rem" }}>
        {offer.image_url ? <Image src={offer.image_url} width={480} height={240} alt="" unoptimized style={{ width: "100%", height: "auto", maxHeight: 240, objectFit: "cover" }} /> : null}
        <h2>{offer.name}</h2><p>{offer.price_cents === null ? "Enquire for pricing" : formatAud(offer.price_cents)}</p><p className="small">{offer.active ? "Active offer" : "Draft — activate before publishing"}</p><button className="button ghost" disabled>Preview only</button>
      </article>)}</section>
      {!preview.offers.length ? <p>Add your first offer in the owner dashboard.</p> : null}
    </>}
  </main>;
}
