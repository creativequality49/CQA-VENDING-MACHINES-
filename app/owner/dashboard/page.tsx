"use client";

import dashboardStyles from "./dashboard.module.css";
import { WorkspaceConstellation } from "@/components/WorkspaceConstellation";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { hasIncludedCqaWorker } from "@/lib/cqa-worker-access";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CQA_PLANS, CQA_WORKERS, formatAud, getBrowserSupabaseClient } from "@/lib/cqa-marketplace";

type Business = { id: string; name: string; slug: string; category: string; plan: "starter" | "pro" | "elite"; status: string; verified: boolean };
type Machine = { id: string; slug: string; title: string; status: string };
type Offer = { id: string; name: string; offer_type: string; price_cents: number | null; active: boolean };
type Order = { id: string; customer_email: string | null; status: string; amount_cents: number; currency: string; created_at: string };
type Booking = { id: string; customer_name: string; customer_email: string; status: string; created_at: string; notes: string | null };
type ConnectedAccount = { stripe_account_id: string | null; onboarding_complete: boolean; charges_enabled: boolean; payouts_enabled: boolean };
type Worker = { worker_id: string; enabled: boolean };
type PlanSubscription = { plan: string; status: string; current_period_end: string | null; cancel_at_period_end: boolean; stripe_customer_id: string | null };
type WorkerSubscription = { worker_id: string; status: string; current_period_end: string | null; cancel_at_period_end: boolean; stripe_customer_id: string | null };

export default function OwnerDashboardPage() {
  const supabase = useMemo(() => getBrowserSupabaseClient(), []);
  const router = useRouter();  const search = useSearchParams();
  const [checking, setChecking] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [machine, setMachine] = useState<Machine | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderError, setOrderError] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [account, setAccount] = useState<ConnectedAccount | null>(null);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [planSubscription, setPlanSubscription] = useState<PlanSubscription | null>(null);
  const [foundingAccess, setFoundingAccess] = useState<{ active: boolean; aiAvailable?: boolean } | null>(null);
  const [workerSubscriptions, setWorkerSubscriptions] = useState<WorkerSubscription[]>([]);
  const [billingBusy, setBillingBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [offerName, setOfferName] = useState("");
  const [offerType, setOfferType] = useState("service");
  const [price, setPrice] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [deliveryDescription, setDeliveryDescription] = useState("");
  const [deliveryTiming, setDeliveryTiming] = useState("");
  const [supportDetails, setSupportDetails] = useState("");
  const [refundTerms, setRefundTerms] = useState("");
  const [changeRequest, setChangeRequest] = useState("");

  const load = useCallback(async (ownerId: string, accessToken: string) => {
    setError("");
    const { data: businesses, error: businessError } = await supabase.from("cqa_businesses").select("id,name,slug,category,plan,status,verified").eq("owner_id", ownerId).order("created_at", { ascending: true }).limit(1);
    if (businessError) { setError(businessError.message); setChecking(false); return; }
    const first = (businesses?.[0] as Business | undefined) || null;
    setBusiness(first);
    if (!first) { setChecking(false); return; }

    const [machineResult, offerResult, bookingResult, accountResult, workerResult, planBillingResult, workerBillingResult, orderResult] = await Promise.all([
      supabase.from("cqa_machines").select("id,slug,title,status").eq("business_id", first.id).limit(1),
      supabase.from("cqa_offers").select("id,name,offer_type,price_cents,active").eq("business_id", first.id).order("sort_order"),
      supabase.from("cqa_bookings").select("id,customer_name,customer_email,status,created_at,notes").eq("business_id", first.id).order("created_at", { ascending: false }).limit(20),
      supabase.from("cqa_connected_accounts").select("stripe_account_id,onboarding_complete,charges_enabled,payouts_enabled").eq("business_id", first.id).maybeSingle(),
      supabase.from("cqa_business_workers").select("worker_id,enabled").eq("business_id", first.id),
      supabase.from("cqa_plan_subscriptions").select("plan,status,current_period_end,cancel_at_period_end,stripe_customer_id").eq("business_id", first.id).maybeSingle(),
      supabase.from("cqa_worker_subscriptions").select("worker_id,status,current_period_end,cancel_at_period_end,stripe_customer_id").eq("business_id", first.id),
      supabase.from("cqa_orders").select("id,customer_email,status,amount_cents,currency,created_at").eq("business_id", first.id).order("created_at", { ascending: false }).limit(20)
    ]);
    const firstMachine = (machineResult.data?.[0] as Machine | undefined) ?? null;
    setMachine(firstMachine);
    if (firstMachine && !["active", "trialing"].includes(planBillingResult.data?.status || "")) {
      const query = new URLSearchParams({ businessId: first.id, machineId: firstMachine.id });
      const access = await fetch(`/api/owner/founding-access?${query}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store"
      }).then(async (response) => response.ok ? await response.json() : null).catch(() => null);
      setFoundingAccess(access);
    } else {
      setFoundingAccess(null);
    }
    setOffers((offerResult.data as Offer[] | null) || []);
    setBookings((bookingResult.data as Booking[] | null) || []);
    setAccount((accountResult.data as ConnectedAccount | null) || null);
    setWorkers((workerResult.data as Worker[] | null) || []);
    setPlanSubscription((planBillingResult.data as PlanSubscription | null) || null);
    setWorkerSubscriptions((workerBillingResult.data as WorkerSubscription[] | null) || []);
    setOrders((orderResult.data as Order[] | null) || []);
    setOrderError(orderResult.error ? "Orders could not be loaded. Refresh to try again." : "");
    setChecking(false);
  }, [supabase]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const id = data.session?.user.id ?? null;
      setUserId(id);
      if (id && data.session) void load(id, data.session.access_token); else router.replace("/login?next=/owner/dashboard");
    });
  }, [load, router, supabase]);

  useEffect(() => {
    if (search.get("created") === "1") setMessage("Your business machine has been created. Activate the CQA plan below to continue launch setup.");
    if (search.get("stripe") === "return") setMessage("Stripe Connect onboarding returned successfully. Account status may take a moment to refresh.");
    if (search.get("billing") === "success") setMessage("CQA billing checkout completed. Stripe is confirming the subscription now.");
    if (search.get("billing") === "cancelled") setMessage("CQA billing checkout was cancelled. No new subscription was activated.");
    if (search.get("billing") === "required") setMessage("Your workspace was created, but the CQA plan still needs payment activation.");
    const selectedWorker = search.get("worker") || search.get("addWorker");
    if (selectedWorker) setMessage("AI worker selected. Complete its monthly subscription from the AI Worker Store below.");
  }, [search]);

  async function addOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!business || !machine || !userId) return;
    setError("");
    const cents = price.trim() ? Math.round(Number(price) * 100) : null;
    if (cents !== null && (!Number.isFinite(cents) || cents < 0)) { setError("Enter a valid price."); return; }
    const { error: insertError } = await supabase.from("cqa_offers").insert({ business_id: business.id, machine_id: machine.id, name: offerName.trim(), description: offerDescription.trim() || null, offer_type: offerType, price_cents: cents, currency: "aud", active: true, fulfillment_config: {
      deliveryDescription: deliveryDescription.trim(), deliveryTiming: deliveryTiming.trim(),
      supportDetails: supportDetails.trim(), refundTerms: refundTerms.trim()
    } });
    if (insertError) { setError(insertError.message); return; }
    setOfferName(""); setOfferDescription(""); setPrice("");
    setDeliveryDescription(""); setDeliveryTiming(""); setSupportDetails(""); setRefundTerms("");
    setMessage("Offer added to your machine workspace.");
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id === userId) await load(userId, data.session.access_token);
  }

  async function startBilling(kind: "plan" | "worker", value: string) {
    if (!business) return;
    setError("");
    setBillingBusy(`${kind}:${value}`);
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      setError("Please log in again before changing billing.");
      setBillingBusy("");
      return;
    }
    const body = kind === "plan"
      ? { kind, businessId: business.id, plan: value }
      : { kind, businessId: business.id, workerId: value };
    const response = await fetch("/api/cqa-billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    const result = await response.json().catch(() => ({}));
    setBillingBusy("");
    if (!response.ok || !result.url) {
      setError(result.error || "Unable to start secure CQA billing.");
      return;
    }
    window.location.assign(result.url);
  }

  async function manageBilling() {
    if (!business) return;
    setError("");
    setBillingBusy("portal");
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      setError("Please log in again before managing billing.");
      setBillingBusy("");
      return;
    }
    const response = await fetch("/api/cqa-billing/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ businessId: business.id })
    });
    const result = await response.json().catch(() => ({}));
    setBillingBusy("");
    if (!response.ok || !result.url) {
      setError(result.error || "Unable to open Stripe billing management.");
      return;
    }
    window.location.assign(result.url);
  }

  async function requestChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!business || !userId || !changeRequest.trim()) return;
    const { error: requestError } = await supabase.from("cqa_change_requests").insert({ business_id: business.id, requested_by: userId, request_type: "owner_request", payload: { request: changeRequest.trim() }, sensitive: false, status: "pending" });
    if (requestError) { setError(requestError.message); return; }
    setChangeRequest(""); setMessage("Change request sent to CQA for review.");
  }

  async function connectStripe() {
    if (!business) return;
    setError("");
    if (!["active", "trialing"].includes(planSubscription?.status || "") && !foundingAccess?.active) {
      setError("Your machine needs an active plan or founding access before connecting customer payments.");
      return;
    }
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) { setError("Please log in again before connecting Stripe."); return; }
    const response = await fetch("/api/marketplace/connect", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ businessId: business.id }) });
    const result = (await response.json()) as { url?: string; error?: string };
    if (!response.ok || !result.url) { setError(result.error || "Unable to start Stripe onboarding."); return; }
    window.location.assign(result.url);
  }

  async function logout() { await supabase.auth.signOut(); window.location.assign("/"); }

  if (checking) return <main className="container" style={{ paddingTop: "3rem" }}><p>Loading your secure CQA workspace…</p></main>;
  if (!userId) return <main className="container" style={{ paddingTop: "3rem", paddingBottom: "4rem" }}><section className="glass-card" style={{ padding: "1.5rem" }}><span className="eyebrow">OWNER LOGIN REQUIRED</span><h1>Your business workspace is protected.</h1><Link href="/login?next=/owner/dashboard" className="button primary">Log in to Owner Dashboard</Link></section></main>;
  if (!business) return <main className="container" style={{ paddingTop: "3rem", paddingBottom: "4rem" }}><section className="glass-card" style={{ padding: "1.5rem" }}><span className="eyebrow">NO MACHINE YET</span><h1>Create your first CQA business machine.</h1><p className="small">Your account is active, but no business is connected to it yet.</p><Link href="/onboarding" className="button primary">Start Business Onboarding</Link></section></main>;

  const enabledWorkerIds = new Set(workers.filter((worker) => worker.enabled).map((worker) => worker.worker_id));
  const activePlan = ["active", "trialing"].includes(planSubscription?.status || "");
  const activeMachine = activePlan || Boolean(foundingAccess?.active);
  const foundingAI = Boolean(foundingAccess?.active && foundingAccess.aiAvailable);
  const workerBillingById = new Map(workerSubscriptions.map((item) => [item.worker_id, item]));
  const planDefinition = CQA_PLANS.find((item) => item.key === business.plan);
  return (
    <main className={`${dashboardStyles.page} container owner-dashboard`} style={{ paddingTop: "2rem", paddingBottom: "4rem" }}>
      <section className="glass-card" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}><div><span className="eyebrow">CQA OWNER WORKSPACE</span><h1 style={{ marginBottom: ".4rem" }}>{business.name}</h1><p className="small">{business.category} · {business.plan.toUpperCase()} · Machine status: <strong>{machine?.status || business.status}</strong></p></div><div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}><Link className="button primary" href="/owner/setup">Build / Edit Machine</Link><Link className="button ghost" href="/owner/orders">Order fulfilment</Link><Link className="button ghost" href="/owner/marketplace-upload">Private product files</Link><Link className="button ghost" href="/owner/integrations">Connections</Link><button className="button ghost" type="button" onClick={logout}>Log out</button></div></div>
        {message ? <div role="status" style={{ marginTop: "1rem", padding: ".75rem", border: "1px solid rgba(80,255,180,.35)", borderRadius: 10 }}>{message}</div> : null}
        {error ? <div role="alert" style={{ marginTop: "1rem", padding: ".75rem", border: "1px solid rgba(255,70,100,.4)", borderRadius: 10 }}>{error}</div> : null}
      </section>

      <div style={{ marginBottom: "1rem" }}>
      <Link className="button primary" href="/owner/operations">Open sales, stock & delivery overview →</Link>
      <WorkspaceConstellation nodes={[
        { id: "store", label: "Storefront", href: machine ? `/machine/${machine.slug}` : "/owner/setup", description: "Open your business storefront" },
        { id: "orders", label: "Orders", href: "/owner/orders", description: "Customer briefs and fulfilment" },
        { id: "files", label: "Private files", href: "/owner/marketplace-upload", description: "Manage protected product files" },
        { id: "connections", label: "Connections", href: "/owner/integrations", description: "Manage your service integrations" },
        { id: "workers", label: "AI workers", href: "/workers", description: "Explore available AI workers" },
        { id: "settings", label: "Machine setup", href: "/owner/setup", description: "Edit your business machine" },
      ]} />
      </div>

      <section className="grid grid-3" style={{ marginBottom: "1rem" }}>
        <article className="glass-card" style={{ padding: "1rem" }}><span className="eyebrow">OFFERS</span><h2>{offers.length}</h2><p className="small">Products, services and bookings configured.</p></article>
        <article className="glass-card" style={{ padding: "1rem" }}><span className="eyebrow">LEADS / BOOKINGS</span><h2>{bookings.length}</h2><p className="small">Most recent requests visible below.</p></article>
        <article className="glass-card" style={{ padding: "1rem" }}><span className="eyebrow">AI WORKERS</span><h2>{foundingAI || (activePlan && ["pro", "elite"].includes(planSubscription?.plan || "")) ? 3 : enabledWorkerIds.size}</h2><p className="small">Operational workers enabled.</p></article>
      </section>

      <section className="grid grid-2" style={{ marginBottom: "1rem" }}>
        <article className="glass-card" style={{ padding: "1.25rem" }}>
          {foundingAccess?.active ? <>
            <span className="eyebrow">CQA FOUNDING MEMBERS</span>
            <h2>Founding access is active</h2>
            <p className="small">View your access dates and allowances in your founding member dashboard.</p>
            <Link className="button ghost" href="/founders/dashboard">View founding access</Link>
          </> : <>
          <span className="eyebrow">CQA MACHINE BILLING</span>
          <h2>{planDefinition?.name || business.plan.toUpperCase()} plan</h2>
          <p className="small">Status: <strong>{planSubscription?.status || "payment required"}</strong>{planSubscription?.cancel_at_period_end ? " · cancels at period end" : ""}</p>
          <p className="small">{planDefinition ? `${planDefinition.price} AUD/month · ${planDefinition.fee}% marketplace fee` : "Monthly CQA machine subscription"}</p>
          <div style={{ display: "flex", gap: ".7rem", flexWrap: "wrap" }}>
            {!activePlan ? <button className="button primary" type="button" disabled={Boolean(billingBusy)} onClick={() => startBilling("plan", business.plan)}>{billingBusy.startsWith("plan:") ? "Opening Stripe…" : "Activate Machine Plan"}</button> : null}
            {planSubscription?.stripe_customer_id ? <button className="button ghost" type="button" disabled={Boolean(billingBusy)} onClick={manageBilling}>{billingBusy === "portal" ? "Opening…" : "Manage CQA Billing"}</button> : null}
          </div></>}
        </article>

        <article className="glass-card" style={{ padding: "1.25rem" }}>
          <span className="eyebrow">CUSTOMER PAYMENTS</span><h2>Stripe Connect</h2>
          <p className="small">{account?.onboarding_complete && account.charges_enabled ? "Your connected business account is ready to accept eligible machine payments." : activeMachine ? "Connect the business’s own Stripe account before CQA publishes paid offers." : "Stripe Connect requires an active machine plan or founding access."}</p>
          <div style={{ display: "flex", gap: ".7rem", flexWrap: "wrap" }}>
            <button className={activeMachine ? "button primary" : "button ghost"} type="button" disabled={!activeMachine} onClick={connectStripe}>{account?.stripe_account_id ? "Continue / Review Stripe Setup" : "Connect Business Stripe"}</button>
            {machine?.status === "live" ? <Link className="button ghost" href={`/machine/${machine.slug}`}>View Live Machine</Link> : null}
          </div>
        </article>
      </section>

      <section className="grid grid-2" style={{ marginBottom: "1rem" }}>
        <form onSubmit={addOffer} className="glass-card" style={{ padding: "1.25rem", display: "grid", gap: ".8rem" }}><span className="eyebrow">MACHINE OFFERS</span><h2>Add an offer</h2><input required placeholder="Offer name" value={offerName} onChange={(e) => setOfferName(e.target.value)} /><textarea rows={3} placeholder="Description" value={offerDescription} onChange={(e) => setOfferDescription(e.target.value)} /><div className="grid grid-2"><select value={offerType} onChange={(e) => setOfferType(e.target.value)}><option value="service">Service</option><option value="booking">Booking</option><option value="quote">Quote</option><option value="consultation">Consultation</option><option value="physical_product">Physical product</option><option value="digital_product">Digital product</option><option value="subscription">Subscription</option></select><input type="number" min="0" step="0.01" placeholder="AUD price (optional)" value={price} onChange={(e) => setPrice(e.target.value)} /></div><p className="small">Describe how customers receive this offer, when to expect it, how to get help and your refund terms. These details appear on the customer page. Adding these details does not automate delivery.</p><label><span className="small">Delivery method / what customers receive</span><textarea rows={2} maxLength={2000} value={deliveryDescription} onChange={(e) => setDeliveryDescription(e.target.value)} /></label><label><span className="small">Delivery timing</span><input maxLength={500} value={deliveryTiming} onChange={(e) => setDeliveryTiming(e.target.value)} /></label><label><span className="small">Customer support contact / instructions</span><textarea rows={2} maxLength={1000} value={supportDetails} onChange={(e) => setSupportDetails(e.target.value)} /></label><label><span className="small">Refund / cancellation terms</span><textarea rows={3} maxLength={2000} value={refundTerms} onChange={(e) => setRefundTerms(e.target.value)} /></label><button className="button primary" type="submit">Add Offer</button></form>
        <form onSubmit={requestChange} className="glass-card" style={{ padding: "1.25rem", display: "grid", gap: ".8rem" }}><span className="eyebrow">CONVERSATIONAL CHANGES</span><h2>Ask CQA to change your machine</h2><p className="small">Describe the change in normal language. The request is stored for review before sensitive changes are applied.</p><textarea required rows={6} placeholder="Example: Add an emergency call-out service and move it to the first slot." value={changeRequest} onChange={(e) => setChangeRequest(e.target.value)} /><button className="button primary" type="submit">Send Change Request</button></form>
      </section>

      <section className="glass-card" style={{ padding: "1.25rem", marginBottom: "1rem" }}><span className="eyebrow">CURRENT OFFERS</span><h2>Your machine inventory</h2><p className="small">Manage physical stock, shipping countries, digital delivery and product availability in your product workspace.</p><Link href="/owner/products" className="button primary">Manage products & delivery →</Link>{offers.length ? <div className="revenue-stack">{offers.map((offer) => <div key={offer.id}><span>{offer.active ? "ON" : "OFF"}</span><strong>{offer.name}</strong><small>{offer.offer_type.replaceAll("_", " ")} · {formatAud(offer.price_cents)}</small></div>)}</div> : <p className="small">No offers yet. Add your first service or product above.</p>}</section>

      <section className="glass-card" style={{ padding: "1.25rem", marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", alignItems: "end" }}>
          <div><span id="ai-workforce" className="eyebrow">AI WORKER STORE</span><h2>Receptionist, sales and marketing drafts</h2><p className="small">Three draft workers are included in active Pro and Enterprise. Starter can add individual subscriptions. Review outputs before sending or publishing.</p></div>
          {planSubscription?.stripe_customer_id ? <button className="button ghost" type="button" onClick={manageBilling} disabled={Boolean(billingBusy)}>Manage billing</button> : null}
        </div>
        <div className="grid grid-2">
          {CQA_WORKERS.map(([id, name, price, description]) => {
            const billing = workerBillingById.get(id);
            const included = foundingAI || hasIncludedCqaWorker(planSubscription?.plan, planSubscription?.status, id);
            const active = included || (["active", "trialing"].includes(billing?.status || "") && enabledWorkerIds.has(id) && activePlan);
            return (
              <article key={id} className="glass-card" style={{ padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: ".7rem", alignItems: "center" }}><h3 style={{ margin: 0 }}>{name}</h3><span className="eyebrow">{included ? "INCLUDED" : active ? "ACTIVE" : billing?.status || "AVAILABLE"}</span></div>
                <p className="small">{description}</p>
                <strong>{included ? foundingAI ? "Included in founding access" : "Included in your plan" : `$${price} AUD/month on Starter`}</strong>
                <div style={{ marginTop: ".7rem" }}>
                  {active ? <Link href={`/owner/workers?worker=${id}`} className="button primary">Open worker</Link> : null}
                  {active && foundingAI ? null : active
                    ? <button type="button" className="button ghost" onClick={manageBilling} disabled={Boolean(billingBusy)}>Manage subscription</button>
                    : <button type="button" className="button primary" disabled={!activePlan || Boolean(billingBusy)} onClick={() => startBilling("worker", id)}>{!activePlan ? "Activate plan first" : billingBusy === `worker:${id}` ? "Opening Stripe…" : "Subscribe & Activate"}</button>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="glass-card" style={{ padding: "1.25rem", marginBottom: "1rem" }}><span className="eyebrow">CUSTOMER PAYMENTS</span><h2>Recent orders</h2><p className="small">Payment status is confirmed by Stripe. Pending orders are not paid revenue.</p>{orderError ? <p role="alert">{orderError}</p> : orders.length ? <div className="revenue-stack">{orders.map((order) => <div key={order.id}><span>{order.status.toUpperCase()}</span><strong>{new Intl.NumberFormat("en-AU", { style: "currency", currency: order.currency.toUpperCase() }).format(order.amount_cents / 100)}</strong><small>{order.customer_email || "Customer email unavailable"} · {new Date(order.created_at).toLocaleDateString("en-AU")}</small></div>)}</div> : <p className="small">No customer orders yet.</p>}</section>

      <section className="glass-card" style={{ padding: "1.25rem" }}><span className="eyebrow">LATEST CUSTOMER REQUESTS</span><h2>Bookings and enquiries</h2>{bookings.length ? <div className="revenue-stack">{bookings.map((booking) => <div key={booking.id}><span>{booking.status.toUpperCase()}</span><strong>{booking.customer_name}</strong><small>{booking.customer_email} · {new Date(booking.created_at).toLocaleDateString("en-AU")}{booking.notes ? ` · ${booking.notes.slice(0, 90)}` : ""}</small></div>)}</div> : <p className="small">No customer requests yet.</p>}</section>
    </main>
  );
}
