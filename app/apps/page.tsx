import Link from "next/link";
import type { Metadata } from "next";
import { cqaAppModules } from "./modules";
import styles from "./apps.module.css";

export const metadata: Metadata = {
  title: "CQA Apps",
  description: "One place to open your CQA storefront builder, purchases, merchant operations and AI business tools.",
  alternates: { canonical: "/apps" }
};

export default function AppsPage() {
  return (
    <main className={`container ${styles.launcher}`}>
      <header className={styles.hero}>
        <span className="eyebrow">YOUR CQA WORKSPACE</span>
        <h1>One place for your business.</h1>
        <p>Build your machine, manage your work and return to your purchases. Choose an app below; your existing account and access stay with you.</p>
        <div className={styles.actions}>
          <Link className="button primary" href="/owner/dashboard">Open business dashboard</Link>
          <Link className="button ghost" href="/account">My purchases</Link>
          <Link className={styles.textLink} href="/login?next=/apps">Sign in to CQA →</Link>
        </div>
      </header>

      <section aria-labelledby="apps-heading" className={styles.catalogue}>
        <div className={styles.sectionHeading}>
          <div><span className="eyebrow">CHOOSE YOUR NEXT STEP</span><h2 id="apps-heading">Your apps & tools</h2></div>
          <Link href="/onboarding" className={styles.textLink}>New here? Set up your business →</Link>
        </div>
        <div className={styles.grid}>
          {cqaAppModules.map((app, index) => (
            <article key={app.id} className={`glass-card ${styles.app}`}>
              <div className={styles.cardTop}><span className={styles.number}>{String(index + 1).padStart(2, "0")}</span><span className={styles.access}>{app.access}</span></div>
              <h3>{app.title}</h3>
              <p className={styles.description}>{app.description}</p>
              <p className={styles.note}>{app.note}</p>
              <Link className={`button ghost ${styles.open}`} href={app.href}>{app.action} <span aria-hidden="true">↗</span></Link>
            </article>
          ))}
        </div>
      </section>

      <aside className={`glass-card ${styles.optional}`} aria-labelledby="optional-heading">
        <div><span className="eyebrow">ADDITIONAL CAPABILITIES</span><h2 id="optional-heading">Creator Studio & voice agents</h2></div>
        <p>A business image/video studio and telephone agents are not connected to this workspace yet. For content today, use the marketing worker to prepare drafts. Separate creator experiences and voice services do not share your business access automatically.</p>
        <Link className={styles.textLink} href="/owner/integrations">Review my business connections →</Link>
      </aside>
      <p className={styles.help}>Need a hand choosing where to start? <Link href="/contact?service=support">Contact CQA support</Link>.</p>
    </main>
  );
}
