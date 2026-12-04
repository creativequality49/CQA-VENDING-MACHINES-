import Link from "next/link";
import JourneyNav from "@/components/JourneyNav";
import VendingConsole from "@/components/VendingConsole";
import { CQA_AUTOMATION_OFFERS } from "@/lib/cqa-automation-catalog";
import { isCqaLiveCatalogCheckoutAllowed } from "@/lib/cqa-launch-gate";
import styles from "../journey.module.css";

export const metadata = {
  alternates: { canonical: "/automations" },
  title: "CQA Business Automations | Creative Quality Australia",
  description: "Explore CQA business automation plans and register interest in assisted early access."
};

export default function AutomationsPage() {
  const launchApproved = isCqaLiveCatalogCheckoutAllowed();
  const packages = CQA_AUTOMATION_OFFERS.filter((item) => item.category === "package");
  const specialist = CQA_AUTOMATION_OFFERS.filter((item) => item.category === "worker" || item.category === "industry");
  const custom = CQA_AUTOMATION_OFFERS.find((item) => item.category === "custom");

  const renderOffer = (offer: (typeof CQA_AUTOMATION_OFFERS)[number], featured = false) => {
    return (
      <article className={`${styles.tile} automation-offer${featured ? " automation-offer-featured" : ""}`} key={offer.id} id={offer.id}>
        <span className={styles.kicker}>{offer.category === "package" ? "AUTOMATION PACKAGE" : offer.category === "industry" ? "INDUSTRY AUTOMATION" : "AI AUTOMATION WORKER"}</span>
        <h3>{offer.name}</h3>
        <p className="automation-description">{offer.description}</p>
        <ul className="automation-features">
          {offer.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}
        </ul>
        <div className="automation-offer-actions">
          <Link href={`/pricing#automation-${offer.id}`} className={styles.secondary} aria-label={`View pricing for ${offer.name}`}>View pricing</Link>
        </div>
      </article>
    );
  };

  return (
    <main className={`cqa-automation-page ${styles.shell}`}>
      <JourneyNav current="automations" />
      <section className={`${styles.hero} automation-hero`}>
        <div>
          <span className={styles.kicker}>CQA automation marketplace</span>
          <h1>Choose what your <span>machine automates.</span></h1>
          <p className="automation-availability">{launchApproved ? "Checkout available" : "Prelaunch · payments paused"}</p>
          <p>{launchApproved ? "Agree your workflow scope, tool compatibility and delivery timing with CQA, review the setup and monthly costs, then complete your implementation brief after confirmed payment." : "Explore proposed packages while we verify delivery, payments and customer access. View pricing to register your interest without paying or starting a subscription."}</p>
          <div className={styles.actions}>
            <a href="#packages" className={styles.primary}>View automation packages</a>
            <Link href="/contact?service=automation-implementation" className={styles.secondary}>Request a custom build</Link>
          </div>
        </div>
        <div data-theme-art className="automation-console">
          <VendingConsole title="CQA Automation Machine" label="Select a bay to see what it does" actionLabel="View workflow" items={[...packages, ...specialist].slice(0, 6).map((offer, index) => ({
            code: `${index < 3 ? "A" : "B"}${index % 3 + 1}`,
            title: offer.name,
            symbol: ["↻", "⇄", "✦", "⌕", "+", "◎"][index],
            description: offer.description,
            href: `#${offer.id}`
          }))} />
        </div>

      </section>

      <section className="automation-process" aria-label="How it works">
        <article><span className={styles.kicker}>01 · CHOOSE</span><h3>Pick the job to automate</h3><p className="small">Select a packaged system or specialist AI automation worker.</p></article>
        <article><span className={styles.kicker}>{launchApproved ? "02 · PAY" : "02 · REGISTER INTEREST"}</span><h3>{launchApproved ? "Secure Stripe checkout" : "No payment during prelaunch"}</h3><p className="small">{launchApproved ? "The first payment includes setup plus month one. Future invoices contain the monthly subscription only." : "Join the early-access list. We will confirm availability, scope and pricing before inviting you to purchase."}</p></article>
        <article><span className={styles.kicker}>03 · IMPLEMENT</span><h3>CQA configures the workflow</h3><p className="small">We connect the agreed tools, configure the workflow and prepare it for your business.</p></article>
      </section>

      <section id="packages" className="automation-section">
        <span className={styles.kicker}>CORE PACKAGES</span>
        <h2>Scale from one automation to an AI operations layer.</h2>
        <p className="small">Starter covers one agreed workflow. Pro connects up to three automations. Specialist workers below have a defined job, such as lead qualification or follow-up. Confirm scope, tool compatibility and delivery timing with CQA.</p>
        <div className="automation-offers automation-packages">{packages.map((offer, index) => renderOffer(offer, index === 1))}</div>
      </section>

      <section className="automation-section">
        <span className={styles.kicker}>SPECIALIST AUTOMATIONS</span>
        <h2>Add only the operational capacity your business needs.</h2>
        <div className="automation-offers automation-specialists">{specialist.map((offer) => renderOffer(offer))}</div>
      </section>

      {custom ? (
        <section className="automation-custom" id={custom.id}>
          <div>
            <h2>{custom.name}</h2>
            <p>{custom.description}</p>
            <p className="small">Your quote depends on scope, integrations and support requirements.</p>
          </div>
          <Link href="/contact?service=automation-implementation" className={styles.primary}>Request a custom quote</Link>
        </section>
      ) : null}

      <div className={`${styles.tile} automation-machine-link`}><div><h2>Give your business its own storefront</h2><p>Choose your business name, colour and offer layout in the machine demo.</p></div><Link href="/#custom-machine-demo" className={styles.secondary}>Customise a machine preview</Link></div>

      <section className="automation-comparison" aria-labelledby="automation-comparison-title">
        <h2 id="automation-comparison-title">Compare the core packages</h2>
        <div className="automation-offers automation-packages">{packages.map((offer) => <article key={offer.id}>
          <h3>{offer.name}</h3><p className="small">{offer.id === "automation_starter" ? "One agreed workflow" : offer.id === "automation_pro" ? "Up to three connected automations" : "AI workers, integrations and multi-step workflows"}</p>
        </article>)}</div>
        <p className="small">Monitoring frequency, support response times, integration costs and delivery dates must be agreed for your project.</p>
        <Link className={styles.secondary} href="/pricing#automations">View automation pricing</Link>
      </section>
      <section className="automation-faq" aria-labelledby="automation-faq-title">
        <h2 id="automation-faq-title">Your implementation questions</h2>
        {[
          ["How does implementation work?", "Discuss the workflow and tools with CQA, agree the scope and review the charges before purchase. After a confirmed purchase, send your implementation brief and payment reference."],
          ["What information should I provide?", "Your business details, chosen package, desired outcome, workflow and tools. Do not send passwords, API keys or card details through the contact form."],
          ["Which integrations are supported?", "Compatibility depends on the tools and permitted access your workflow requires. Confirm compatibility with CQA before committing."],
          ["How long will delivery take?", "Delivery timing is agreed for each project; these package summaries do not promise a universal turnaround."],
          ["Who owns the automation?", "Agree bespoke deliverables, configuration exports, licences, access and offboarding arrangements in your implementation brief."],
          ["How do cancellation and refunds work?", "Review the CQA refund policy and agree any project-specific terms before purchase. Contact support to request cancellation or discuss a service problem."],
          ["Are third-party costs included?", "Confirm required software subscriptions, usage charges and who pays them in your agreed scope before incurring extra costs."],
          ["How is business data handled?", "Review the privacy policy and agree required access, retention and security arrangements before sharing business data. Use only authorised sources and access methods."]
        ].map(([question, answer]) => <details key={question}><summary>{question}</summary><p className="small">{answer}</p></details>)}
        <p className="small"><Link href="/terms">Service terms</Link> · <Link href="/refund-policy">Refunds and cancellation</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/contact?service=automation-implementation">Discuss your implementation</Link></p>
      </section>

      <section className="automation-responsibility">
        <span className={styles.kicker}>DATA & PLATFORM RESPONSIBILITY</span>
        <p className="small">Automations that collect third-party data are configured only for sources and access methods the customer is permitted to use. CQA does not position bypassing access controls or prohibited scraping as a product feature.</p>
      </section>
    </main>
  );
}
