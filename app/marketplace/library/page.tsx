"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getBrowserSupabaseClient } from "@/lib/cqa-marketplace";

type Purchase = { orderId: string; title: string; downloadable: boolean };
async function accessToken() {
  const { data } = await getBrowserSupabaseClient().auth.getSession();
  return data.session?.access_token || "";
}
export default function MarketplaceLibraryPage() {
  const [products, setProducts] = useState<Purchase[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [pendingDownload, setPendingDownload] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(true);
  const mounted = useRef(false);
  const authEpoch = useRef(0);
  const loadEpoch = useRef(0);
  const loadAbort = useRef<AbortController | null>(null);
  const activeDownload = useRef<AbortController | null>(null);
  const invalidateSession = useCallback(() => {
    authEpoch.current++;
    loadEpoch.current++;
    loadAbort.current?.abort();
    activeDownload.current?.abort();
    activeDownload.current = null;
  }, []);
  const load = useCallback(async () => {
    const auth = authEpoch.current;
    const request = ++loadEpoch.current;
    loadAbort.current?.abort();
    const controller = new AbortController();
    loadAbort.current = controller;
    const current = () => mounted.current && auth === authEpoch.current &&
      request === loadEpoch.current && !controller.signal.aborted;
    setLoading(true); setLoadError(false); setDownloadError(""); setProducts([]);
    try {
      const access = await accessToken();
      if (!current()) return;
      if (!access) { setSignedIn(false); return; }
      setSignedIn(true);
      const response = await fetch("/api/marketplace/library", {
        headers: { Authorization: `Bearer ${access}` }, cache: "no-store", signal: controller.signal
      });
      if (!current()) return;
      if (response.status === 401) { setSignedIn(false); return; }
      if (!response.ok) throw Error("Could not load your purchases.");
      const result = await response.json();
      if (!current()) return;
      if (!Array.isArray(result.products) || result.products.some((item: Purchase) =>
        !item || typeof item.orderId !== "string" || typeof item.title !== "string" ||
        typeof item.downloadable !== "boolean")) throw Error("Invalid purchase response.");
      setProducts(result.products);
    } catch { if (current()) setLoadError(true); }
    finally { if (current()) setLoading(false); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void load();
    let reload: ReturnType<typeof setTimeout> | undefined;
    const { data } = getBrowserSupabaseClient().auth.onAuthStateChange(() => {
      invalidateSession();
      setProducts([]); setLoadError(false); setDownloadError(""); setPendingDownload(null); setSignedIn(false); setLoading(true);
      if (reload) clearTimeout(reload);
      reload = setTimeout(() => { if (mounted.current) void load(); }, 0);
    });
    return () => {
      mounted.current = false;
      invalidateSession();
      if (reload) clearTimeout(reload);
      data.subscription.unsubscribe();
    };
  }, [load, invalidateSession]);
  async function download(orderId: string) {
    if (activeDownload.current) return;
    const auth = authEpoch.current;
    const controller = new AbortController();
    activeDownload.current = controller;
    setPendingDownload(orderId);
    const current = () => mounted.current && auth === authEpoch.current && !controller.signal.aborted;
    setDownloadError("");
    try {
      const access = await accessToken();
      if (!current()) return;
      if (!access) { setSignedIn(false); setProducts([]); return; }
      const response = await fetch(`/api/marketplace/download?orderId=${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Bearer ${access}` }, cache: "no-store", signal: controller.signal
      });
      if (!current()) return;
      if (!response.ok) throw Error("Secure download unavailable.");
      const result = await response.json();
      if (!current()) return;
      const url = new URL(result.url);
      if (url.protocol !== "https:") throw Error("Invalid download link.");
      window.location.assign(url.href);
    } catch { if (current()) setDownloadError("Secure download unavailable. Please retry."); }
    finally {
      if (activeDownload.current === controller) {
        activeDownload.current = null;
        if (current()) setPendingDownload(null);
      }
    }
  }
  return <main className="container" style={{ paddingBottom: "2rem" }}>
    <h1 className="section-title">Marketplace Purchases</h1>
    <p className="small">Sign in with the verified email used at checkout to see eligible digital orders.</p>
    {downloadError && <p role="alert">{downloadError}</p>}
    <p role="status">{pendingDownload !== null ? "Preparing your secure download…" : ""}</p>
    {loading ? <p role="status">Loading purchases…</p> : loadError ?
      <section className="glass-card" style={{ padding: "1rem" }}>
        <p role="alert">Could not load your purchases. This doesn’t mean your purchase is missing.</p>
        <button className="cta secondary" onClick={() => void load()}>Try again</button>
      </section> : !signedIn ?
      <Link href="/login?next=/marketplace/library" className="cta">Sign in</Link> :
      <section className="glass-card" style={{ padding: "1rem" }}>
        {!products.length && <p>No eligible digital purchases yet. If you’ve just checked out, wait a moment and refresh. You can also <Link href="/account">check My Purchases</Link> for your order.</p>}
        {products.map(p => <div key={p.orderId} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", padding: "0.7rem 0", overflowWrap: "anywhere" }}>
          <span>{p.title}</span>
          {p.downloadable ? <button className="cta secondary" aria-disabled={pendingDownload !== null} onClick={() => void download(p.orderId)}>
            {pendingDownload === p.orderId ? "Preparing download…" : "Secure download"}
          </button> :
            <Link href={`/account/orders/${encodeURIComponent(p.orderId)}`}>File version needs confirmation. View order details</Link>}
        </div>)}
        <button className="cta secondary" onClick={() => void load()}>Refresh</button>
      </section>}
  </main>;
}
