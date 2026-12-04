import Link from "next/link";
import JourneyNav from "@/components/JourneyNav";
import MachineArtwork from "@/components/MachineArtwork";
import { CQA_AUTOMATION_OFFERS, CQA_CUSTOM_AUTOMATION_PRICING, firstPaymentAud, type CqaAutomationOffer } from "@/lib/cqa-automation-catalog";
import { isCqaLiveCatalogCheckoutAllowed, isNewCqaCheckoutAllowed } from "@/lib/cqa-launch-gate";
import { CQA_PLANS, CQA_WORKERS, PRO_LAUNCH_SETUP_AUD } from "@/lib/cqa-marketplace";
import journey from "@/app/journey.module.css";
import styles from "./pricing-board.module.css";

export const metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing | Creative Quality Australia",
  description: "Compare CQA digital vending machine plans, monthly AI worker add-ons, and setup and ongoing costs for business automations."
};

const planCopy = {
  starter: {
    intro: "Create a branded digital storefront with guided setup.",
    action: "Choose Starter",
    features: ["Branded machine and business profile", "Guided setup and image uploads", "Products, services and lead capture", "Stripe payment connection", "Private owner dashboard"]
  },
  pro: {
    intro: "Prepare a richer storefront with help drafting offers and marketing.",
    action: "Build My Digital Vending Machine",
    features: ["Everything in Starter", "Bookings, subscriptions and offer details", "Custom colours, hero image and product images", "Receptionist, sales and marketing drafts", "Owner-configured purchase automations"]
  },
  elite: {
    intro: "Get a done-for-you draft with CQA review and launch support.",
    action: "Choose Enterprise",
    features: ["Everything in Pro", "Advanced fulfilment and commerce links", "CQA review and launch support", "All three AI draft workers"]
  }
} as const;

const proPlan = CQA_PLANS.find((plan) => plan.key === "pro")!;
const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });

function AutomationPrice({ offer, approved }: { offer: CqaAutomationOffer; approved: boolean }) {
  const firstPayment = firstPaymentAud(offer);
  if (offer.setupAud === null || offer.monthlyAud === null || firstPayment === null) return null;

  return (
    <>
      <dl className={styles.charges}>
        <div><dt>One-time setup</dt><dd>{aud.format(offer.setupAud)}</dd></div>
        <div><dt>Per month</dt><dd>{aud.format(offer.monthlyAud)}</dd></div>
      </dl>
      <p className={styles.firstPayment}>{approved ? "First payment" : "Proposed first payment"} <strong>{aud.format(firstPayment)}</strong></p>
    </>
  );
}

function AutomationTile({ offer, approved, specialist = false }: { offer: CqaAutomationOffer; approved: boolean; specialist?: boolean }) {
  const Title = specialist ? "h4" : "h3";

  return (
    <article className={`${journey.tile} ${styles.card}`} id={`automation-${offer.id}`}>
      <Title>{offer.name}</Title>
      <p>{offer.description}</p>
      <AutomationPrice offer={offer} approved={approved} />
      <div className={`${journey.actions} ${styles.offerActions}`}>
        {approved && offer.paymentUrl ? (
          <a href={offer.paymentUrl} className={journey.primary} aria-label={`Buy ${offer.name} securely with Stripe`}>Buy securely with Stripe</a>
        ) : (
          <Link href="/founding-customers" className={journey.secondary} aria-label={`Register early interest in ${offer.name}`}>Register early interest</Link>
        )}
        <Link href={`/automations#${offer.id}`} className={journey.secondary} aria-label={`Review the workflow for ${offer.name}`}>Review workflow</Link>
      </div>
    </article>
  );
}

export default function PricingPage() {
  const launchApproved = isNewCqaCheckoutAllowed();
  const automationLaunchApproved = isCqaLiveCatalogCheckoutAllowed();
  const packages = CQA_AUTOMATION_OFFERS.filter((offer) => offer.category === "package");
  const specialists = CQA_AUTOMATION_OFFERS.filter((offer) => offer.category === "worker" || offer.category === "industry");
  const custom = CQA_AUTOMATION_OFFERS.find((offer) => offer.category === "custom");
  const { setup, monthly } = CQA_CUSTOM_AUTOMATION_PRICING;

  return (
    <main className={`${journey.shell} ${styles.board}`}>
      <JourneyNav current="pricing" />
      <header className={`${journey.hero} ${styles.hero}`}>
        <div>
          <h1>Digital vending <em>machine pricing</em></h1>
          <p>Compare machine plans, AI worker add-ons and business automations. All prices are in Australian dollars (AUD).</p>
          <nav className={journey.actions} aria-label="Pricing sections">
            <a className={journey.secondary} href="#machine-plans">Machine plans</a>
            <a className={journey.secondary} href="#ai-workers">AI workers</a>
            <a className={journey.secondary} href="#automations">Automations</a>
          </nav>
        </div>
        <MachineArtwork variant="scene" decorative priority />
      </header>

      {!launchApproved && (
        <aside className={`${journey.tile} ${styles.notice}`} aria-label="Checkout availability">
          <div><strong>Live checkout is paused</strong><p>Preview your machine for free while CQA completes customer launch checks.</p></div>
          <Link href="/founding-customers" className={journey.secondary}>Register early interest</Link>
        </aside>
      )}

      <section id="machine-plans" className={styles.group} aria-labelledby="machine-plans-title">
        <div className={styles.sectionHead}>
          <h2 id="machine-plans-title">Monthly machine plans</h2>
          <p>Give customers one place to browse offers, buy, request a booking and get in touch.</p>
        </div>
        <div className={journey.tiles}>
          {CQA_PLANS.map((plan) => {
            const copy = planCopy[plan.key];
            return (
              <article key={plan.key} className={`${journey.tile} ${styles.card}`}>
                <div className={styles.cardHeading}>
                  <h3>{plan.name}</h3>
                  {plan.key === "pro" && <span className={styles.recommended}>Recommended</span>}
                </div>
                <div className={styles.amount}><strong>{aud.format(plan.price)}</strong><span>AUD / month</span></div>
                <p className={styles.saleFee}>{plan.fee}% CQA sale fee + Stripe processing fees</p>
                <p>{copy.intro}</p>
                <ul className={styles.features}>
                  <li>{plan.slots} and up to {plan.integrationSlots} connected tools</li>
                  {copy.features.map((feature) => <li key={feature}>{feature}</li>)}
                </ul>
                <Link href={`/onboarding?plan=${plan.key}`} className={plan.key === "pro" ? journey.primary : journey.secondary}>
                  {launchApproved ? copy.action : `Preview ${plan.name}`}
                </Link>
              </article>
            );
          })}
        </div>

        <article className={`${journey.tile} ${styles.launch}`} id="pro-launch">
          <div>
            <h3>Pro Launch Package</h3>
            <p>CQA helps implement your storefront, structure offers, apply your branding and prepare receptionist and sales follow-up drafts for launch review.</p>
          </div>
          <div>
            <dl className={styles.charges}>
              <div><dt>One-time setup</dt><dd>{aud.format(PRO_LAUNCH_SETUP_AUD)}</dd></div>
              <div><dt>Pro per month</dt><dd>{aud.format(proPlan.price)}</dd></div>
            </dl>
            <p className={styles.firstPayment}>{launchApproved ? "First payment" : "Proposed first payment"} <strong>{aud.format(PRO_LAUNCH_SETUP_AUD + proPlan.price)}</strong></p>
            <Link href={launchApproved ? "/onboarding?plan=pro&package=launch" : "/founding-customers"} className={journey.primary}>
              {launchApproved ? "Choose Pro Launch Package" : "Register early interest"}
            </Link>
          </div>
        </article>
      </section>

      <section id="ai-workers" className={styles.group} aria-labelledby="ai-workers-title">
        <div className={styles.sectionHead}>
          <h2 id="ai-workers-title">AI draft workers</h2>
          <p>All three workers are included with active Pro and Enterprise plans. Active Starter customers can subscribe to individual workers at the monthly prices shown. You review drafts before sending or publishing.</p>
        </div>
        <div className={journey.tiles}>
          {CQA_WORKERS.map(([id, name, price, description]) => (
            <article key={id} className={journey.tile}>
              <h3>{name}</h3>
              <div className={styles.amount}><strong>{aud.format(price)}</strong><span>AUD / month on Starter</span></div>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className={`${journey.actions} ${styles.more}`}>
          <Link href="/workers#workers" className={journey.secondary}>Meet the AI workers</Link>
        </div>
      </section>

      <section id="automations" className={styles.group} aria-labelledby="automations-title">
        <div className={styles.sectionHead}>
          <h2 id="automations-title">Business automations</h2>
          <p>Prices are in AUD. The first payment covers setup and the first month. Future invoices cover the monthly subscription. Confirm software costs, integrations and timing with CQA before purchase.</p>
          {!automationLaunchApproved && <p>These prices are proposed while automation checkout is paused.</p>}
        </div>
        <div className={journey.tiles}>
          {packages.map((offer) => <AutomationTile key={offer.id} offer={offer} approved={automationLaunchApproved} />)}
        </div>

        <h3 className={styles.subheading}>Specialist automations</h3>
        <div className={journey.tiles}>
          {specialists.map((offer) => <AutomationTile key={offer.id} offer={offer} approved={automationLaunchApproved} specialist />)}
        </div>

        {custom && (
          <article className={`${journey.tile} ${styles.launch}`} id={`automation-${custom.id}`}>
            <div>
              <h3>{custom.name}</h3>
              <p>{custom.description} Final pricing depends on scope, integrations and support.</p>
            </div>
            <div>
              <dl className={styles.charges}>
                <div><dt>One-time setup</dt><dd>{aud.format(setup[0])}–{aud.format(setup[1])}+</dd></div>
                <div><dt>Per month</dt><dd>{aud.format(monthly[0])}–{aud.format(monthly[1])}+</dd></div>
              </dl>
              <Link href="/contact?service=automation-implementation" className={journey.primary}>Request a custom quote</Link>
            </div>
          </article>
        )}
      </section>

      <section className={`${journey.tile} ${styles.support}`} aria-labelledby="pricing-help-title">
        <h2 id="pricing-help-title">Need help with setup?</h2>
        <p>Ask CQA about premium machine setup, custom automations or AI worker implementation. An enquiry is free.</p>
        <div className={journey.actions}>
          <Link href="/contact?service=premium-setup" className={journey.primary}>Request premium setup</Link>
          <Link href="/contact?service=support" className={journey.secondary}>Customer support</Link>
        </div>
      </section>

      <section className={styles.group} aria-labelledby="pricing-faq-title">
        <h2 id="pricing-faq-title">Before you launch</h2>
        <div className={journey.tiles}>
          <article className={journey.tile}>
            <h3>What happens after I choose a plan?</h3>
            <p>Create your owner account, add your business details and continue to secure checkout when available. Guided setup helps you prepare your machine and connect your payment account.</p>
          </article>
          <article className={journey.tile}>
            <h3>Can I set up my own machine?</h3>
            <p>Yes. You can use guided setup on a monthly plan. Pro Launch adds CQA implementation support for a one-time {aud.format(PRO_LAUNCH_SETUP_AUD)} fee.</p>
          </article>
          <article className={journey.tile}>
            <h3>What can I sell?</h3>
            <p>Present products, services, bookings, subscriptions, quotes and external commerce links according to your business setup. Customer payments require your connected payment account.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
