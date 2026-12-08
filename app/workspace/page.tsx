import Image from "next/image";
import { CQA_ART } from "@/lib/cqa-offer-art";
import Link from "next/link";
import { MachineHousing } from "@/components/MachineHousing";
import styles from "./workspace.module.css";

export const metadata = {
  title: "My Dashboard | Creative Quality Australia",
  description: "Open the dashboard for your business machine, or find your CQA orders and downloads.",
};

export default function BusinessWorkspacePage() {
  return (
    <main className={`${styles.workspace} cqa-machine-page`}>
      <MachineHousing>
        <header className={`${styles.intro} cqa-page-intro`}>
          <span className="eyebrow">CQA ACCOUNT</span>
          <h1>My Dashboard</h1>
          <p>Manage your business or find your purchases. Each area has its own sign-in.</p>
        </header>
        <section className={styles.options} aria-label="Choose your dashboard">
          <article className={`${styles.option} ${styles.business}`}>
            <div className={styles.art}><Image src={CQA_ART.machine} fill sizes="(max-width: 640px) 90vw, 40vw" alt="" unoptimized /></div>
            <h2>My Business</h2>
            <ul>
              <li>Machine</li>
              <li>Products</li>
              <li>Orders</li>
              <li>Automations</li>
              <li>Billing</li>
            </ul>
            <p>Manage your machine, products, orders, automations and billing.</p>
            <Link href="/owner/dashboard">Open Business Dashboard<span aria-hidden="true"> →</span></Link>
          </article>
          <article className={`${styles.option} ${styles.purchases}`}>
            <div className={styles.art}><Image src={CQA_ART.prompts} fill sizes="(max-width: 640px) 90vw, 40vw" alt="" unoptimized /></div>
            <h2>My Purchases</h2>
            <ul>
              <li>Orders</li>
              <li>Downloads</li>
            </ul>
            <p>Track orders and find your digital downloads.</p>
            <Link href="/account">Open My Orders &amp; Downloads<span aria-hidden="true"> →</span></Link>
          </article>
        </section>
        <nav className="cqa-account-strip" aria-label="Account shortcuts">
          <Link href="/account">Orders</Link>
          <Link href="/owner/products">Products</Link>
          <Link href="/vault">Library</Link>
        </nav>
        <Link className={styles.vault} href="/vault">Open the Customer Vault</Link>
      </MachineHousing>
    </main>
  );
}
