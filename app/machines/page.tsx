import Link from "next/link";
import MachineArtwork from "@/components/MachineArtwork";
import StorefrontExample from "@/components/StorefrontExample";
import { CQA_PLANS } from "@/lib/cqa-marketplace";
import styles from "./machines.module.css";

const collection = [
  { kind: "beauty", plan: "pro", name: "The Business Machine", use: "Services and bookings", description: "Give customers a branded storefront to explore services, request bookings and discover memberships.", details: ["Your branding and imagery", "Services and booking enquiries", "Three AI draft workers included"] },
  { kind: "creator", plan: "starter", name: "The Creator Machine", use: "Digital offers and content", description: "Bring digital products, content and customer enquiries together in one storefront.", details: ["Four selling slots to start", "Guided setup and owner workspace", "Optional AI draft workers"] },
  { kind: "business", plan: "elite", name: "The Enterprise Machine", use: "Larger catalogues", description: "Build a storefront with more room for offers, connected tools and support during launch.", details: ["Expanded selling and integration capacity", "Three AI draft workers included", "Priority CQA review and launch support"] },
] as const;

export default function MachinesPage() {
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.intro}>
          <p className={styles.kicker}>CQA Machine Collection</p>
          <h1>Your business.<br /> <em>Open 24/7.</em></h1>
          <p>Give customers one place to shop, book and get in touch. Find the digital vending machine that fits what you sell.</p>
          <div className={styles.actions}>
            <a href="#collection" className="studio-button">Explore machines <span aria-hidden="true">↓</span></a>
            <Link href="/pricing" className={styles.secondary}>Compare plans</Link>
          </div>
        </div>
        <div className={styles.art}>
          <MachineArtwork variant="scene" priority className={styles.machine} />
        </div>
      </header>

      <div id="collection" className={styles.collection}>
        <h2>Choose your machine</h2>
        <div className={styles.grid}>
          {collection.map((item) => {
            const plan = CQA_PLANS.find(({ key }) => key === item.plan)!;
            return (
              <article className={styles.product} key={item.plan}>
                <div className={styles.preview}><StorefrontExample kind={item.kind} /></div>
                <div className={styles.details}>
                  <p className={styles.kicker}>{item.use}</p>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <ul>{item.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
                  <div className={styles.cost}>
                    <strong>${plan.price}</strong> <small>AUD / month</small>
                    <p>{plan.fee}% CQA sale fee + Stripe processing</p>
                  </div>
                  <Link className="studio-button" href={`/onboarding?plan=${plan.key}`}>Preview {plan.name} <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className={styles.help}>
        <div><h2>Need help with setup?</h2><p>Talk to CQA about your offers, branding and launch.</p></div>
        <Link href="/contact?service=premium-setup" className={styles.secondary}>Discuss my setup <span aria-hidden="true">→</span></Link>
      </div>
    </main>
  );
}
