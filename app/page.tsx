import Image from "next/image";
import Link from "next/link";
import CustomMachineDemo from "@/components/CustomMachineDemo";
import VendingConsole from "@/components/VendingConsole";
import StorefrontExample from "@/components/StorefrontExample";
import WorkerShowcase from "@/components/WorkerShowcase";
import MachineBuildDemo from "@/components/MachineBuildDemo";
import { CQA_PLANS } from "@/lib/cqa-marketplace";
import styles from "./home-hero.module.css";

const steps = [
  ["01", "Choose your direction", "A creator brand, a local service or a business with more to offer. Start with the machine that fits."],
  ["02", "Make it unmistakably yours", "Add your business details, brand colours, logo and offers. See your preview before paying."],
  ["03", "Prepare your customer journey", "Review your offers, payment connection and delivery details in your owner workspace."],
  ["04", "Review, then publish", "Complete the launch requirements and publish your branded storefront when it is ready."]
];

export default function HomePage() {
  return <main className="studio-page">
    <section className={styles.hero} data-theme-art>
      <div className={styles.heroGrid}>
        <div className={styles.heroCopy}>
          <span className={styles.kicker}>Creative Quality Australia · Digital vending</span>
          <h1>Your business. <em>Inside a machine.</em></h1>
          <p className={styles.description}>Give customers one branded storefront to discover your products, book services and explore memberships.</p>
          <div className={styles.actions}>
            <Link href="/onboarding?plan=pro" className={styles.primary}>Design my machine <span aria-hidden="true">→</span></Link>
            <a href="#custom-machine-demo">Try the machine demo</a>
          </div>
          <p className={styles.note}>Free design preview. No payment required.</p>
        </div>
        <figure className={styles.stage}>
          <Image src="/images/cqa-digital-vending-machine.png" alt="Black and chrome CQA vending cabinet with a robotic arm and pink and aqua lighting" width={1086} height={1448} sizes="(max-width: 800px) 90vw, 42vw" priority />
          <div className={`${styles.feature} ${styles.featureBrand}`}><strong>Branded storefront</strong><span>Custom colours and offers</span></div>
          <div className={`${styles.feature} ${styles.featureOwner}`}><strong>Owner workspace</strong><span>Manage offers and orders</span></div>
          <figcaption>Illustrative digital machine design</figcaption>
        </figure>
      </div>
    </section>
    <nav className={styles.featureNav} aria-label="Explore CQA tools">
      <Link href="/machines">Machine collection</Link>
      <Link href="/workspace">Business workspace</Link>
      <Link href="/workers">AI draft workers</Link>
      <Link href="/automations">Automations</Link>
    </nav>

    <CustomMachineDemo />

    <section className="studio-section studio-wrap">
      <div className="studio-section-head"><div><span className="studio-kicker">ONE PLATFORM. YOUR KIND OF BUSINESS.</span><h2>Make your next<br/>impression count.</h2></div><p>Give customers something clear to explore, an offer they understand and a simple way to take the next step.</p></div>
      <div className="studio-audience-grid">
        <article className="studio-audience"><StorefrontExample kind="beauty"/><div><span className="studio-kicker">FOR SERVICE BUSINESSES</span><h3>Turn interest into an enquiry.</h3><p>Show treatments, services and memberships with a clear booking or enquiry path.</p><Link href="/onboarding?plan=pro">Design a business machine →</Link></div></article>
        <article className="studio-audience"><StorefrontExample kind="creator"/><div><span className="studio-kicker">FOR CREATORS</span><h3>Give every offer a home.</h3><p>Organise digital offers, memberships and business enquiries around your own brand.</p><Link href="/onboarding?plan=starter">Design a creator machine →</Link></div></article>
      </div>
      <p className="studio-micro">Sample businesses and layouts shown. Digital checkout and customer launch remain subject to verification.</p>
      <details className={styles.featureExplorer}>
        <summary>Explore machine features</summary>
        <div data-theme-art>
          <VendingConsole label="CQA BUSINESS MACHINE" items={[
            { code: "A1", title: "Products", description: "Give every product its own display bay. Build a storefront around your brand.", image: "/images/slots/sneaker.svg", href: "/machines" },
            { code: "A2", title: "Services", description: "Present your services with a clear next step for enquiries and quotes.", image: "/images/slots/bag.svg", href: "/machines" },
            { code: "A3", title: "Bookings", description: "Let customers explore appointment and booking offers in one place.", image: "/images/slots/watch.svg", href: "/machines" },
            { code: "B1", title: "Digital goods", description: "Preview a branded machine for digital products and collections.", image: "/images/slots/tablet.svg", href: "/onboarding?plan=starter" },
            { code: "B2", title: "Memberships", description: "Design recurring offers and membership experiences for your audience.", image: "/images/slots/headphones.svg", href: "/pricing" },
            { code: "B3", title: "AI workers", description: "Explore AI draft workers for customer enquiries, sales and marketing.", image: "/images/slots/camera.svg", href: "/workers" }
          ]} />
        </div>
      </details>
      <Link className="studio-text-link" href="/digital-vending-machine">Explore the interactive machine <span aria-hidden="true">→</span></Link>
    </section>

    <section className="studio-dark-band"><div className="studio-wrap studio-section"><div className="studio-section-head"><div><span className="studio-kicker">FROM FIRST IDEA TO YOUR FIRST PREVIEW</span><h2>Build with intention.<br/><em>See it take shape.</em></h2></div><a href="#machine-build-demo" className="studio-text-link">Watch the example build →</a></div><div className="studio-steps">{steps.map(([number,title,description])=><article key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div><MachineBuildDemo/></div></section>

    <section className="studio-section studio-wrap"><div className="studio-section-head"><div><span className="studio-kicker">A LITTLE MORE HEADSPACE</span><h2>Your business knowledge.<br/><em>Three focused workers.</em></h2></div><p>Prepare replies, follow-ups and marketing copy. You review the drafts and decide what happens next.</p></div><WorkerShowcase compact/><div className="studio-actions"><Link href="/workers" className="studio-button-secondary">Meet your draft workers →</Link></div></section>

    <section className="studio-section studio-wrap studio-plan-section"><div className="studio-section-head"><div><span className="studio-kicker">CLEAR PLANS. ROOM TO GROW.</span><h2>Choose your starting point.</h2></div><Link href="/pricing" className="studio-text-link">Compare every inclusion →</Link></div><div className="studio-plans">{CQA_PLANS.map(plan=><article key={plan.key} className={plan.key==="pro"?"studio-plan studio-plan-featured":"studio-plan"}><span className="studio-kicker">{plan.key==="pro"?"THE BUSINESS BUILDER":plan.key==="starter"?"YOUR FIRST MACHINE":"GUIDED IMPLEMENTATION"}</span><h3>{plan.name}</h3><p>{plan.slots} · {plan.setupMode}</p><ul>{plan.features.slice(1,4).map(feature=><li key={feature}>{feature}</li>)}</ul><Link href={`/onboarding?plan=${plan.key}`} className={plan.key==="pro"?"studio-button":"studio-button-secondary"}>Preview {plan.name} →</Link></article>)}</div></section>

    <section className="studio-section studio-wrap studio-faq"><div><span className="studio-kicker">A FEW GOOD QUESTIONS</span><h2>Know what<br/>comes next.</h2><Link href="/contact?service=support" className="studio-text-link">Talk to CQA →</Link></div><div>
      <details><summary>Can I try the design before paying?</summary><p>Yes. Use the free questionnaire and preview to see an illustrative storefront with your business details. A preview is not a published or payment-enabled machine.</p></details>
      <details><summary>Will the AI workers run my business automatically?</summary><p>The receptionist, sales and marketing workers prepare drafts using your business information. Customer replies, publishing and commitments remain under your review.</p></details>
      <details><summary>Can customers pay and receive downloads now?</summary><p>Live customer payments remain paused while payment, private delivery and account-isolation verification is completed. Explore the preview or register for assisted early access.</p></details>
      <details><summary>What if I want help with setup?</summary><p>Request premium setup or custom automation support. We will confirm the scope with you before implementation. The optional Pro Launch Package is listed on the pricing page.</p></details>
    </div></section>
    <section className="studio-wrap studio-final"><div><span className="studio-kicker">YOUR NEXT CHAPTER STARTS WITH A PREVIEW</span><h2>Make room for<br/><em>your big idea.</em></h2><p>Design first. Review the details. Take the next step with confidence.</p></div><div><Link href="/onboarding?plan=pro" className="studio-button">Create my free preview →</Link><Link href="/founding-customers" className="studio-text-link">Register for assisted early access →</Link></div></section>
  </main>;
}
