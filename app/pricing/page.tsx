import Link from "next/link";
import { MachineHousing } from "@/components/MachineHousing";
import PlanTerminal from "@/components/PlanTerminal";
import MachineArtwork from "@/components/MachineArtwork";
import { CQA_PLANS } from "@/lib/cqa-marketplace";
import { isCqaLiveCatalogCheckoutAllowed, isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams;
  const checkoutAvailable = isNewCqaCheckoutAllowed();
  const liveCheckout = isCqaLiveCatalogCheckoutAllowed();
  const sandboxCheckout = checkoutAvailable && !liveCheckout;
  return (
    <main className="container neon-pricing-page cqa-offer-page cqa-mobile-pricing studio-pricing cqa-titanium cqa-machine-page" style={{ paddingTop: "1.25rem", paddingBottom: "3rem" }}>
      <MachineHousing>
      <style>{`@media(max-width:700px){.cqa-mobile-pricing{padding-top:1rem!important}.cqa-mobile-pricing .pricing-neon-hero{padding:1.1rem!important}.cqa-mobile-pricing .pricing-neon-hero h1{font-size:2rem}.cqa-mobile-pricing .pricing-plan-grid{display:grid;grid-template-columns:1fr;gap:1rem}.cqa-mobile-pricing .neon-plan{min-width:0;width:100%;padding:1.2rem!important}.cqa-mobile-pricing .neon-enter-button{display:flex;justify-content:center;text-align:center;width:100%}.cqa-mobile-pricing .plan-display strong{font-size:2.3rem}}`}</style>
      <section className="marketplace-neon-hero pricing-neon-hero cqa-page-intro cqa-page-intro-split">
        <div>
          <span className="eyebrow">MACHINE PLANS · AUD</span>
          <h1>Choose your machine plan.</h1>
          <p>Compare monthly plans for your branded storefront. Preview a machine for free, or ask CQA to help with setup.</p>
        </div>
        <div className="marketplace-live-panel"><MachineArtwork variant="scene" priority /></div>
      </section>
      {!checkoutAvailable ? (
        <aside className="cqa-status-strip" aria-label="Launch status">
          <div><strong>Preview is free. Live checkout is paused.</strong><p>Browse plans and build a sample machine while we finish testing.</p></div>
          <Link href="/founding-customers" className="button ghost">Register early interest</Link>
        </aside>
      ) : null}
      {sandboxCheckout ? (
        <aside className="cqa-status-strip" aria-label="Launch status">
          <div><strong>Test checkout only.</strong><p>This Preview is for sandbox testing. Do not use real payment details.</p></div>
        </aside>
      ) : null}
      <PlanTerminal key={plan ?? "default"} initialPlan={plan} plans={CQA_PLANS}/>
      <ul className="cqa-trust" aria-label="What the prices include">
        <li>Prices in AUD</li>
        <li>First payment is month one</li>
        <li>Sale fee and Stripe fees extra</li>
        <li>{liveCheckout ? "Secure checkout available" : sandboxCheckout ? "Sandbox checkout only" : "Checkout is paused"}</li>
      </ul>
      <section className="glass-card" style={{ padding: "1.25rem", marginTop: "1.5rem" }}><span className="eyebrow">OPTIONAL EXPERT HELP</span><h2>Prefer CQA to build it with you?</h2><p>Keep the self-service machine builder free to preview, or request premium setup, custom automation and AI worker implementation. An enquiry does not charge you.</p><div style={{ display: "flex", flexWrap: "wrap", gap: ".75rem" }}><Link href="/contact?service=premium-setup" className="button primary">Request Premium Setup</Link><Link href="/workers" className="button ghost">Explore AI Workers</Link><Link href="/automations" className="button ghost">Compare Automation Packages</Link></div></section>
      <section className="cqa-launch-package glass-card" aria-labelledby="launch-package-title">
        <div><span className="eyebrow">PRO LAUNCH PACKAGE</span><h2 id="launch-package-title">Get your machine ready with CQA.</h2><p>For owners who want help implementing their storefront: business setup, offer structure, branding, receptionist and sales follow-up drafts, and a launch review.</p><p className="cqa-package-price"><strong>$997</strong> AUD one-off setup <span>+ $297 AUD / month for Pro</span></p><p className="small">The setup fee applies when you select this package. Standard Pro is available as a monthly plan above.</p></div>
        <Link href={checkoutAvailable ? "/onboarding?plan=pro&package=launch" : "/founding-customers"} className="button primary">{checkoutAvailable ? "Choose Pro Launch Package" : "Register early interest"} →</Link>
      </section>
      <p className="pricing-reassurance">All prices are in AUD. On a monthly plan the first payment is month one and the same amount continues each month. The Pro Launch Package adds a separate A$997 setup fee to the first Pro payment. A CQA sale fee and Stripe payment-processing fees are extra, as are optional Starter worker subscriptions. {liveCheckout ? "Review the total in secure checkout." : sandboxCheckout ? "Any checkout in this Preview is a sandbox test." : "Review the total in secure checkout when payments open."}</p>
      <section className="faq-section"><span className="eyebrow">BEFORE YOU LAUNCH</span><h2>A clear next step.</h2><div className="faq-grid">
        <article><h3>What happens after I choose a plan?</h3><p>{liveCheckout ? "Create your owner account, add your business details and review the total in secure checkout. Then use guided setup to prepare your machine and connect your payment account." : sandboxCheckout ? "Preview your machine first. Use a test account and test payment details if you’re verifying the checkout flow." : "Preview a sample machine for free or register your interest. You won’t be asked to pay while checkout is paused."}</p></article>
        <article><h3>Do I need the launch package?</h3><p>You can set up your machine yourself on a monthly plan. Pro Launch adds CQA implementation support for a one-off $997 setup fee.</p></article>
        <article><h3>What can I offer?</h3><p>Present products, services, bookings, subscriptions, quotes and external commerce links according to your business setup. Customer payments require your connected payment account.</p></article>
        <article><h3>Are AI workers included?</h3><p>Pro and Enterprise include receptionist, sales and marketing workers that prepare drafts for your review. Starter can add individual monthly worker subscriptions. Workers do not send customer replies or publish marketing automatically.</p></article>
      </div></section>
      </MachineHousing>
    </main>
  );
}
