"use client";

import { FormEvent, Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CQA_PLANS, getBrowserSupabaseClient, type PlanKey } from "@/lib/cqa-marketplace";
import { MACHINE_LAYOUT_LABELS, MACHINE_OFFER_LAYOUTS, parseMachineOfferLayout, takeMachineDemoDraft, type MachineOfferLayout } from "@/lib/cqa-machine-demo";
import CqaMachinePreview, { type PreviewOffer } from "@/components/CqaMachinePreview";
import MachineArtwork from "@/components/MachineArtwork";
import JourneyNav from "@/components/JourneyNav";
import journey from "../journey.module.css";
import styles from "./builder.module.css";
import "./onboarding-premium.css";

const STORAGE = "cqa-onboarding-preview-v1";
const PREVIEW_LIFETIME_MS = 24 * 60 * 60 * 1000;
function OnboardingForm() {
  const router = useRouter(); const search = useSearchParams();
  const supabase = useMemo(() => getBrowserSupabaseClient(), []);
  const requestedPlan = search.get("plan");
  const fromMachineDemo = search.get("from") === "machine-demo";
  const initialPlan: PlanKey = requestedPlan === "pro" || requestedPlan === "elite" ? requestedPlan : "starter";
  const [userId, setUserId] = useState<string | null>(null); const [checking, setChecking] = useState(true);
  const [name, setName] = useState(""); const [category, setCategory] = useState("Trades & Services");
  const [description, setDescription] = useState(""); const [location, setLocation] = useState("South Australia");
  const [phone, setPhone] = useState(""); const [businessEmail, setBusinessEmail] = useState("");
  const [plan, setPlan] = useState<PlanKey>(initialPlan);
  const [launchPackage, setLaunchPackage] = useState(initialPlan === "pro" && search.get("package") === "launch");
  const [offers, setOffers] = useState<PreviewOffer[]>([{ name: "", price: "" }]);
  const [colour, setColour] = useState("#ff7bd3"); const [reviewed, setReviewed] = useState(false);
  const [offerLayout, setOfferLayout] = useState<MachineOfferLayout>("shelves");
  const [importedDemo, setImportedDemo] = useState(false);
  const [restored, setRestored] = useState(false); const [usingExample, setUsingExample] = useState(false);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const [submissionMode, setSubmissionMode] = useState<"activate" | "draft">("activate");
  const [step, setStep] = useState(0);
  const busy = useRef(false); const previewRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const incomingDemo = useRef<ReturnType<typeof takeMachineDemoDraft> | undefined>(undefined);
  const chosenPlan = CQA_PLANS.find((item) => item.key === plan)!;
  const stepNames = ["Business", "Offers & style", "Preview", "Plan & launch"];
  const reviewPreview = () => {
    setStep(2);
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const continueStep = () => {
    if (!formRef.current?.reportValidity()) return;
    setStep((current) => Math.min(current + 1, stepNames.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const previousStep = () => {
    setStep((current) => Math.max(current - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    try {
      let saved = null;
      for (const storageName of ["sessionStorage", "localStorage"] as const) {
        try {
          const storage = window[storageName];
          const candidate = JSON.parse(storage.getItem(STORAGE) || "null");
          if (candidate?.version === 2 && typeof candidate.expiresAt === "number" && candidate.expiresAt > Date.now() && candidate.expiresAt <= Date.now() + PREVIEW_LIFETIME_MS + 60_000) {
            if (!saved) saved = candidate;
            continue;
          }
          if (candidate) storage.removeItem(STORAGE);
        } catch { /* Try the other storage if this one is unavailable. */ }
      }
      if (saved) {
        if (typeof saved.name === "string") setName(saved.name.slice(0, 120));
        if (typeof saved.category === "string") setCategory(saved.category.slice(0, 80));
        if (typeof saved.description === "string") setDescription(saved.description.slice(0, 2000));
        if (typeof saved.location === "string") setLocation(saved.location.slice(0, 160));
        if (typeof saved.colour === "string" && /^#[0-9a-f]{6}$/i.test(saved.colour)) setColour(saved.colour);
        setOfferLayout(parseMachineOfferLayout(saved.offerLayout));
        if (Array.isArray(saved.offers)) {
          const safeOffers = saved.offers.slice(0, 3).filter((offer: PreviewOffer) => offer && typeof offer.name === "string" && typeof offer.price === "string").map((offer: PreviewOffer) => ({ name: offer.name.slice(0, 120), price: offer.price.slice(0, 12) }));
          if (safeOffers.length) setOffers(safeOffers);
        }
        setUsingExample(saved.usingExample === true);
        if (!requestedPlan && ["starter", "pro", "elite"].includes(saved.plan)) setPlan(saved.plan);
        if (!requestedPlan && saved.plan === "pro") setLaunchPackage(saved.launchPackage === true);
      }
    } catch { /* Preview remains usable if storage is unavailable. */ }
    if (fromMachineDemo) {
      try {
        if (incomingDemo.current === undefined) incomingDemo.current = takeMachineDemoDraft(window.sessionStorage);
        const draft = incomingDemo.current;
        if (draft) {
          if (draft.name) { setName(draft.name); setUsingExample(false); }
          if (draft.offers.length) setOffers(draft.offers);
          setColour(draft.colour);
          setOfferLayout(draft.offerLayout);
          setImportedDemo(true);
        }
      } catch { /* A blocked or invalid handoff leaves the current draft intact. */ }
    }
    setRestored(true);
  }, [fromMachineDemo, requestedPlan]);
  useEffect(() => {
    if (!restored) return;
    const draft = JSON.stringify({ version: 2, expiresAt: Date.now() + PREVIEW_LIFETIME_MS, name, category, description, location, offers, colour, offerLayout, plan, launchPackage, usingExample });
    try { sessionStorage.setItem(STORAGE, draft); } catch { /* Keep the in-memory draft usable. */ }
    try { localStorage.setItem(STORAGE, draft); } catch { /* Session storage may still preserve the draft. */ }
    setReviewed(false);
  }, [restored, name, category, description, location, offers, colour, offerLayout, plan, launchPackage, usingExample]);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return; if (sessionError) throw sessionError;
      setUserId(data.session?.user.id ?? null); setBusinessEmail(data.session?.user.email ?? "");
    }).catch(() => { if (active) setError("Owner access could not be checked. Please log in again."); }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [supabase]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy.current) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const saveDraft = submitter instanceof HTMLButtonElement && submitter.value === "draft";
    if (usingExample && name.trim() === "Example Studio") { setError("Replace the sample business name with your own before saving or continuing. Trying the example preview is free."); return; }
    if (!saveDraft && !reviewed) { setError("Review your personalised template and confirm it below before continuing."); reviewPreview(); return; }
    if (!userId) { router.push(`/login?next=${encodeURIComponent(`/onboarding?plan=${plan}${plan === "pro" && launchPackage ? "&package=launch" : ""}`)}`); return; }
    busy.current = true; setSubmissionMode(saveDraft ? "draft" : "activate"); setLoading(true); setError("");
    let workspaceSaved = false;
    try {
      const { data: sessionData } = await supabase.auth.getSession(); const token = sessionData.session?.access_token;
      if (!token) { setError("Your login session expired. Please log in again."); return; }
      const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
      const response = await fetch("/api/onboarding", { method: "POST", headers, body: JSON.stringify({ name, category, description, location, phone, businessEmail, plan }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.businessId) { setError(result.error || "Could not create the business workspace."); return; }
      workspaceSaved = true;
      const setupResponse = await fetch(`/api/owner/setup?businessId=${encodeURIComponent(result.businessId)}`, { headers });
      const currentSetup = await setupResponse.json().catch(() => ({}));
      if (!setupResponse.ok) throw new Error("Setup could not be checked");
      const catalogBrief = offers.filter((offer) => offer.name.trim()).map((offer) => `${offer.name.trim()}${offer.price.trim() ? ` — AUD ${offer.price}` : " — price to be confirmed"}`).join("\n");
      const businessMatches = currentSetup.business?.name === name.trim()
        && currentSetup.business?.category === category.trim()
        && currentSetup.business?.location_text === location.trim()
        && currentSetup.business?.description === description.trim();
      const savedPreviewMatches = businessMatches && currentSetup.setup?.business_summary === description.trim()
        && currentSetup.setup?.primary_color === colour
        && parseMachineOfferLayout(currentSetup.machine?.customization?.offerLayout) === offerLayout
        && currentSetup.setup?.answers?.catalogBrief === catalogBrief;
      // Existing setup is never overwritten. An identical saved preview can retry checkout.
      if (result.existing && (!businessMatches || (currentSetup.setup && !savedPreviewMatches))) { setError("You already have a workspace with different saved details. Open your existing setup below to review or change those details before activating; this example has not replaced them."); return; }
      if (!currentSetup.setup) {
        const setupSave = await fetch("/api/owner/setup", { method: "POST", headers, body: JSON.stringify({ businessId: result.businessId, setupMode: plan === "starter" ? "shell" : "guided", businessSummary: description, primaryColor: colour, offerLayout, answers: { catalogBrief }, completedSteps: ["business", "preview"] }) });
        if (!setupSave.ok) { setError("Your workspace is saved, but the preview brief could not be saved. Please retry before checkout."); return; }
      }
      if (saveDraft) { router.push("/owner/dashboard"); return; }
      const billingResponse = await fetch("/api/cqa-billing/checkout", { method: "POST", headers, body: JSON.stringify({ kind: "plan", businessId: result.businessId, plan, launchPackage: plan === "pro" && launchPackage }) });
      const billing = await billingResponse.json().catch(() => ({}));
      if (billingResponse.ok && billing.url) { window.location.assign(billing.url); return; }
      if (billingResponse.status === 409 && billing.error === "This machine plan is already active.") { router.push("/owner/setup"); return; }
      setError(billing.error || "Your workspace is saved. Retry secure checkout to activate it.");
    } catch { setError(workspaceSaved ? "Your workspace is saved. Setup or secure checkout could not be reached; you can retry activation." : "Your workspace could not be saved. Please check your connection and try again."); }
    finally { busy.current = false; setLoading(false); }
  }
  return <div className={styles.stage}>
    <form ref={formRef} onSubmit={submit} className={`glass-card cqa-launch-form cqa-launch-wizard ${styles.wizard}`}>
    <span id="machine-preview" className="cqa-anchor" aria-hidden="true" />
    <nav className="cqa-launch-stepper" aria-label="Launch setup progress" aria-live="polite">
      <span className="cqa-step-count">STEP {step + 1} OF {stepNames.length}</span>
      <div>{stepNames.map((label, index) => <button key={label} type="button" className={index === step ? "is-current" : index < step ? "is-complete" : ""} aria-current={index === step ? "step" : undefined} disabled={index > step} onClick={() => { setStep(index); window.scrollTo({ top: 0, behavior: "smooth" }); }}><i>{index < step ? "✓" : index + 1}</i><span>{label}</span></button>)}</div>
      <h2>{step === 0 ? "Tell us about your business" : step === 1 ? "Add offers and a brand accent" : step === 2 ? "Review your machine preview" : "Choose a plan and launch"}</h2>
      <p>{step === 0 ? "Start with a few details. You can change them any time." : step === 1 ? "These details shape the example shown in your preview." : step === 2 ? "Check what customers will see in your sample storefront." : "Choose how to finish. Review plan costs in Pricing before starting checkout."}</p>
    </nav>
    {step === 0 ? <section className="cqa-wizard-panel cqa-launch-fields" aria-labelledby="business-heading">
      {importedDemo && <p className="small" role="status">Your demo choices are ready to edit in this draft. Add your business details to continue.</p>}
      <div className="cqa-step-example"><div><strong>Want to look around first?</strong><p className="small">Load a sample business to see the preview filled in.</p></div><button type="button" className="button ghost" onClick={() => { setUsingExample(true); setName("Example Studio"); setCategory("Professional Services"); setDescription("Practical advice and personal support for local small businesses. Explore our services or send an enquiry to discuss what you need."); setLocation("Adelaide, South Australia"); setOffers([{ name: "Initial consultation", price: "" }, { name: "Business review", price: "" }]); setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Use example</button></div>
      <h3 id="business-heading">Business details</h3>
      <label><span className="small">Business name</span><input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Example: Summit Plumbing Co." /></label>
      <label><span className="small">Business category</span><select aria-describedby="category-help" value={category} onChange={(e) => setCategory(e.target.value)}>{["Trades & Services", "Beauty", "Fitness", "Coaching", "Professional Services", "Retail", "Creator", "Other"].map((item) => <option key={item}>{item}</option>)}</select><span id="category-help" className="small">Choose from eight business categories.</span></label>
      <label><span className="small">What does the business provide?</span><textarea required minLength={10} maxLength={2000} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your services, products and ideal customers." /></label>
      <div className="grid grid-2"><label><span className="small">Service area / location</span><input required minLength={2} maxLength={160} value={location} onChange={(e) => setLocation(e.target.value)} /></label><label><span className="small">Business phone · optional</span><input maxLength={50} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Add a phone number" /></label></div>
    </section> : null}
    {step === 1 ? <section className="cqa-wizard-panel cqa-launch-fields" aria-labelledby="offers-heading">
      <h3 id="offers-heading">Your first offers <span className="small">Optional</span></h3><p className="small">Add up to three offers. Leave prices blank if you quote individually. These are drafts only and will not create live listings or accept payments.</p>
      <fieldset className="cqa-launch-offers"><legend>Offers</legend>{offers.map((offer, index) => <div key={index} className="grid grid-2 cqa-offer-row"><label><span className="small">Offer {index + 1}</span><input maxLength={120} value={offer.name} placeholder="e.g. Initial consultation" onChange={(event) => setOffers(offers.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} /></label><label><span className="small">Price in AUD · optional</span><input type="number" min="0" max="999999" step="0.01" value={offer.price} placeholder="Price to be confirmed" onChange={(event) => setOffers(offers.map((item, i) => i === index ? { ...item, price: event.target.value } : item))} /></label></div>)}{offers.length < 3 ? <button type="button" className="button ghost" onClick={() => setOffers([...offers, { name: "", price: "" }])}>+ Add another offer</button> : null}</fieldset>
      <div className="cqa-brand-picker"><div><strong>Brand accent</strong><p className="small">Preview your machine with a colour you like.</p></div><label><span className="small">Accent colour</span><input type="color" aria-label="Preview brand accent colour" value={colour} onChange={(event) => setColour(event.target.value)} /><span className="small">{colour}</span></label></div>
      <fieldset className={styles.layoutChoices}><legend>Offer layout</legend>{MACHINE_OFFER_LAYOUTS.map((layout) => (
        <label key={layout}><input type="radio" name="offerLayout" checked={offerLayout === layout} onChange={() => setOfferLayout(layout)} />{MACHINE_LAYOUT_LABELS[layout]}</label>
      ))}</fieldset>
    </section> : null}
    {step === 2 ? <section className="cqa-wizard-panel cqa-launch-preview" aria-labelledby="preview-heading"><div ref={previewRef} id="machine-preview-content"><span className="eyebrow">YOUR PERSONALISED TEMPLATE</span><h3 id="preview-heading">A first look at your machine</h3><p className="small">This is an illustrative design using your answers. It is not AI-generated or published. Review final content and layout in your workspace before publishing.</p><CqaMachinePreview name={name} category={category} description={description} location={location} offers={offers} colour={colour} offerLayout={offerLayout} /></div><div className="cqa-preview-edit-actions"><button type="button" className="button ghost" onClick={() => setStep(0)}>Edit business details</button><button type="button" className="button ghost" onClick={() => setStep(1)}>Edit offers & style</button></div></section> : null}
    {step === 3 ? <section className="cqa-wizard-panel cqa-launch-plan-section"><p className="small" role="status">Customer payments are paused while CQA completes launch verification. You can save a free draft or <Link href="/founding-customers">request founding-customer early access</Link>. Reviewing a plan here does not activate a subscription.</p><fieldset className="cqa-plan-options"><legend className="small">Choose your machine plan</legend><div className="grid grid-3">{CQA_PLANS.map((item) => <label key={item.key} className={`glass-card ${styles.planCard}`}><input type="radio" name="plan" checked={plan === item.key} onChange={() => setPlan(item.key)} /> <strong className={styles.planName}>{item.name}</strong><span className="small"><strong>{item.setupMode}</strong> · {item.automationLevel}</span></label>)}</div></fieldset>
      {plan === "pro" ? <label className="glass-card cqa-launch-package" style={{ padding: "1rem" }}><input type="checkbox" checked={launchPackage} onChange={(event) => setLaunchPackage(event.target.checked)} /> <strong>Add Pro Launch Package</strong><p className="small">Branded setup, offers loaded, payment connection, automation, receptionist and sales follow-up drafts, and launch configuration.</p></label> : null}
      <div className="glass-card cqa-plan-summary"><div><strong>{chosenPlan.name} selected</strong><p className="small"><Link href="/pricing#machine-plans">See plan prices and fees →</Link></p></div><details><summary>What’s included in {chosenPlan.name}</summary><p className="small">{chosenPlan.slots} · {chosenPlan.setupMode} · {chosenPlan.automationLevel}</p><ul className="small">{chosenPlan.features.map((feature) => <li key={feature}>{feature}</li>)}</ul><p className="small">{plan === "starter" ? "You fill and configure the machine yourself using guided setup." : "The paid build prepares drafts from your fuller setup answers. Review and edit them before going live; this free preview does not run AI."} Stripe processing fees are additional. Publishing and taking customer payments requires completing your Stripe connection.</p></details></div>
      <label className="cqa-review-confirmation"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} /><span className="small">I reviewed the storefront preview. I’ll verify my machine in the workspace before publishing.</span></label>
      {userId ? <label className="cqa-contact-email"><span className="small">Business contact email</span><input type="email" required maxLength={200} value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} /></label> : <p className="small">Your preview is free. Login is needed only to save a private workspace or continue to Stripe. Your business draft stays in this browser for up to 24 hours.</p>}
      {error ? <div role="alert" className="cqa-launch-error">{error}{userId ? <p><Link href="/owner/setup">Open my existing machine setup</Link></p> : null}</div> : null}
      <button className="button primary cqa-activate-cta" type="submit" name="action" value="activate" disabled={loading || checking || !restored} style={{ justifyContent: "center" }}>{loading && submissionMode === "activate" ? "Creating secure checkout…" : userId ? "Continue with reviewed preview to Stripe" : "Keep my preview & continue to secure login"}</button>
      <button className="button ghost cqa-save-draft" type="submit" name="action" value="draft" disabled={loading || checking || !restored} style={{ justifyContent: "center" }}>{loading && submissionMode === "draft" ? "Saving your draft…" : userId ? "Save a draft without paying" : "Log in to save a free draft"}</button>
      <p className="small">A saved draft does not activate a plan or buy the Launch Package.</p>
    </section> : null}
    <div className="cqa-wizard-controls">{step > 0 ? <button type="button" className="button ghost" onClick={previousStep}>← Back</button> : <span />}{step < 3 ? <button type="button" className="button primary" onClick={continueStep}>Continue to {stepNames[step + 1]} →</button> : null}</div>
    </form>
    <aside className={styles.handoff} aria-label="Builder guidance">
      <div className={journey.tile}>
        <p className={journey.kicker}>Build checklist</p>
        <h2>Your storefront in four steps</h2>
        <ol>{stepNames.map((label, index) => (
          <li key={label} aria-current={step === index ? "step" : undefined}>
            <span aria-hidden="true">{index < step ? "✓ " : `${index + 1}. `}</span>{label}
          </li>
        ))}</ol>
      </div>
      <div className={journey.tile}>
        <h2>Ready to compare plans?</h2>
        <p>See machine plans, setup packages and add-ons in Pricing.</p>
        <Link className={journey.secondary} href="/pricing">View pricing</Link>
      </div>
    </aside>
  </div>;
}
export default function OnboardingPage() {
  return (
    <main className={`cqa-onboarding-page cqa-premium-builder ${styles.builderPage}`}>
      <div className={journey.shell}>
        <JourneyNav current="build" />
        <header className={`${journey.hero} ${styles.builderHero}`}>
          <div>
            <p className={journey.kicker}>Machine builder</p>
            <h1>Build your digital vending machine</h1>
            <p>Add your business details and preview a branded storefront before creating an account.</p>
          </div>
          <MachineArtwork variant="scene" decorative className={styles.builderArt} />
        </header>
        <Suspense fallback={<p>Loading builder…</p>}><OnboardingForm /></Suspense>
      </div>
    </main>
  );
}
