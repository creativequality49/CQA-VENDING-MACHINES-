import Link from "next/link";
import MachineArtwork from "@/components/MachineArtwork";
import { CQA_PLANS } from "@/lib/cqa-marketplace";
import { isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";

const planCopy = {
  starter: { label: "START SIMPLE", intro: "A clear digital front door for a small business getting started.", cta: "Choose Starter", features: ["Branded machine and business profile", "Guided setup and image uploads", "Products, services and lead capture", "Stripe payment connection", "Private owner dashboard"] },
  pro: { label: "RECOMMENDED", intro: "Your main business machine, with room for more offers and a richer customer experience.", cta: "Build My Digital Vending Machine", features: ["Everything in Starter", "More selling slots and business tools", "Bookings, subscriptions and offer details", "Your colours, hero and product images", "Receptionist, sales and marketing drafts included", "Owner-configured purchase automations"] },
  elite: { label: "FOR LARGER OPERATIONS", intro: "A higher-touch plan for businesses with broader setup and launch needs.", cta: "Choose Enterprise", features: ["Everything in Pro", "Expanded selling and integration capacity", "Advanced fulfilment and commerce links", "CQA review and launch support", "All three AI draft workers included"] }
} as const;

export default function PricingPage() {
  const launchApproved = isNewCqaCheckoutAllowed();
  return (
    <main className="container neon-pricing-page cqa-offer-page cqa-mobile-pricing studio-pricing cqa-titanium" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <style>{`@media(max-width:700px){.cqa-mobile-pricing{padding-top:1rem!important}.cqa-mobile-pricing .pricing-neon-hero{padding:1.1rem!important}.cqa-mobile-pricing .pricing-neon-hero h1{font-size:2rem}.cqa-mobile-pricing .pricing-plan-grid{display:grid;grid-template-columns:1fr;gap:1rem}.cqa-mobile-pricing .neon-plan{min-width:0;width:100%;padding:1.2rem!important}.cqa-mobile-pricing .neon-enter-button{display:flex;justify-content:center;text-align:center;width:100%}.cqa-mobile-pricing .plan-display strong{font-size:2.3rem}}`}</style>
      {!launchApproved ? <aside className="glass-card" style={{ padding: "1.25rem", marginBottom: "1.5rem" }}><strong>Customer launch is not yet approved.</strong><p>Explore the plans and free preview while we finish verification. New live checkouts are paused.</p><Link href="/founding-customers" className="button primary">Register early interest →</Link></aside> : null}
      <section className="marketplace-neon-hero pricing-neon-hero">
        <div>
          <span className="eyebrow">YOUR BUSINESS. OPEN 24/7.</span>
          <h1>Choose your digital vending machine.</h1>
          <p>Give customers one place to browse your offers, buy, request a booking and get in touch. Start with a monthly plan, or choose the Pro Launch Package for help putting your machine together.</p>
        </div>
        <div className="marketplace-live-panel"><MachineArtwork variant="scene" priority /></div>
      </section>
      <section className="neon-plan-grid pricing-plan-grid" aria-label="Monthly machine plans">
        {CQA_PLANS.map((plan) => {
          const item = planCopy[plan.key];
          return <article className={`neon-plan neon-plan-cyan neon-plan-full ${plan.key === "pro" ? "neon-plan-featured" : ""}`} key={plan.key}>
            <span className="plan-popular-badge">{item.label}</span>
            <span className="plan-cap">CQΛ</span>
            <div className="plan-display"><span>{plan.name.toUpperCase()}</span><strong>${plan.price}</strong><small>AUD / MONTH</small></div>
            <p className="plan-intro">{item.intro}</p>
            <div className="plan-features">{item.features.map(feature => <span key={feature}>✓ {feature}</span>)}</div>
            <p className="studio-plan-cost-note">{plan.fee}% CQA sale fee + Stripe processing fees</p>
            <Link href={`/onboarding?plan=${plan.key}`} className="neon-enter-button">{launchApproved ? item.cta : `Preview ${plan.name}`} →</Link>
          </article>;
        })}
      </section>
      <section className="glass-card" style={{ padding: "1.25rem", marginTop: "1.5rem" }}><span className="eyebrow">OPTIONAL EXPERT HELP</span><h2>Prefer CQA to build it with you?</h2><p>Keep the self-service machine builder free to preview, or request premium setup, custom automation and AI worker implementation. An enquiry does not charge you.</p><div style={{ display: "flex", flexWrap: "wrap", gap: ".75rem" }}><Link href="/contact?service=premium-setup" className="button primary">Request Premium Setup</Link><Link href="/contact?service=support" className="button ghost">Customer Support</Link></div></section>
      <section className="cqa-launch-package glass-card" aria-labelledby="launch-package-title">
        <div><span className="eyebrow">PRO LAUNCH PACKAGE</span><h2 id="launch-package-title">Get your machine ready with CQA.</h2><p>For owners who want help implementing their storefront: business setup, offer structure, branding, receptionist and sales follow-up drafts, and a launch review.</p><p className="cqa-package-price"><strong>$997</strong> AUD one-off setup <span>+ $297 AUD / month for Pro</span></p><p className="small">The setup fee applies when you select this package. Standard Pro is available as a monthly plan above.</p></div>
        <Link href={launchApproved ? "/onboarding?plan=pro&package=launch" : "/founding-customers"} className="button primary">{launchApproved ? "Choose Pro Launch Package" : "Register early interest"} →</Link>
      </section>
      <p className="pricing-reassurance">All prices are in AUD. Payment processing fees and optional Starter worker subscriptions are additional. Review your total in secure checkout.</p>
      <section className="faq-section"><span className="eyebrow">BEFORE YOU LAUNCH</span><h2>A clear next step.</h2><div className="faq-grid">
        <article><h3>What happens after I choose a plan?</h3><p>Create your owner account, add your business details and continue to secure checkout. Then use guided setup to prepare your machine and connect your payment account.</p></article>
        <article><h3>Do I need the launch package?</h3><p>You can set up your machine yourself on a monthly plan. Pro Launch adds CQA implementation support for a one-off $997 setup fee.</p></article>
        <article><h3>What can I offer?</h3><p>Present products, services, bookings, subscriptions, quotes and external commerce links according to your business setup. Customer payments require your connected payment account.</p></article>
        <article><h3>Are AI workers included?</h3><p>Pro and Enterprise include receptionist, sales and marketing workers that prepare drafts for your review. Starter can add individual monthly worker subscriptions. Workers do not send customer replies or publish marketing automatically.</p></article>
      </div></section>
    </main>
  );
}
