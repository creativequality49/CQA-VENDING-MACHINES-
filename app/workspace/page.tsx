import Link from "next/link";
import JourneyNav from "@/components/JourneyNav";
import { WorkspaceConstellation } from "@/components/WorkspaceConstellation";
import { CQA_WORKERS } from "@/lib/cqa-marketplace";
import styles from "../journey.module.css";
import workspace from "./workspace.module.css";

export const metadata = {
  alternates: { canonical: "/workspace" },
  title: "Business Workspace | Creative Quality Australia",
  description: "Manage your digital vending machines and AI workforce from one CQA workspace."
};

const workerDescriptions: Record<string, string> = {
  receptionist: "Prepare answers to enquiries and qualified leads for your approval.",
  sales: "Prepare lead follow-ups and sales drafts for your approval.",
  marketing: "Prepare product campaigns, captions and marketing drafts for your approval."
};

export default function BusinessWorkspacePage() {
  return (
    <main className={`container ${styles.shell}`}>
      <JourneyNav current="workspace" />
      <section className={`${styles.hero} ${workspace.hero}`}>
        <div>
          <span className={styles.kicker}>Business workspace</span>
          <h1>Run your business from one <span>workspace.</span></h1>
          <p>Manage your digital storefronts, orders, subscriptions and AI workers. Sign in to see your business data and pick up where you left off.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/owner/dashboard">Open my business dashboard</Link>
            <Link className={styles.secondary} href="/onboarding">Build a digital machine</Link>
          </div>
        </div>
        <WorkspaceConstellation variant="ambient" />
      </section>
      <section className={`${styles.tiles} ${workspace.modules}`} aria-label="Business modules">
        <article className={styles.tile}>
          <span className={styles.kicker}>Digital vending</span>
          <h2>My vending machines</h2>
          <p>Manage your storefront, product listings, orders and machine subscription.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/owner/dashboard">Manage machines</Link>
            <Link className={styles.secondary} href="/marketplace/library">Customer download library</Link>
          </div>
        </article>
        <article className={styles.tile}>
          <span className={styles.kicker}>AI workforce</span>
          <h2>My AI employees</h2>
          <p>Review worker subscriptions and enabled access. Automated execution remains restricted until operational checks pass.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/owner/dashboard#ai-workforce">Manage AI workforce</Link>
            <Link className={styles.secondary} href="/workers">Explore AI workers</Link>
          </div>
        </article>
      </section>
      <section className={workspace.workers} aria-labelledby="workspace-workers">
        <header className={workspace.heading}>
          <div>
            <h2 id="workspace-workers">AI workers for your business</h2>
            <p>Explore the roles your business can use and check which workers are included in your plan.</p>
          </div>
          <Link className={styles.secondary} href="/pricing#ai-workers">View AI worker pricing</Link>
        </header>
        <div className={styles.tiles}>
          {CQA_WORKERS.map(([id, name]) => (
            <article className={styles.tile} key={id}>
              <h3>{name}</h3>
              <p>{workerDescriptions[id] || "Review AI worker capabilities and access."}</p>
              <Link href={`/owner/dashboard?addWorker=${encodeURIComponent(id)}#ai-workforce`} className={styles.secondary} aria-label={`View ${name} access and billing`}>View access and billing</Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
