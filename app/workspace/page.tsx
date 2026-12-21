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
          <p>Manage your business machine or find your purchases.</p>
        </header>
        <section className={styles.options} aria-label="Choose your dashboard">
          <article className={`${styles.option} ${styles.business}`} aria-labelledby="my-business-heading">
            <div className={styles.art}><Image src={CQA_ART.machine} fill sizes="(max-width: 640px) 90vw, 40vw" alt="" unoptimized /></div>
            <h2 id="my-business-heading">My Business</h2>
            <p>Manage your machine, products, orders, automations and billing.</p>
            <Link href="/owner/dashboard">Open Business Dashboard<span aria-hidden="true"> →</span></Link>
          </article>
          <article className={`${styles.option} ${styles.purchases}`} aria-labelledby="my-purchases-heading">
            <div className={styles.art}><Image src={CQA_ART.prompts} fill sizes="(max-width: 640px) 90vw, 40vw" alt="" unoptimized /></div>
            <h2 id="my-purchases-heading">My Purchases</h2>
            <p>Track orders and find your digital downloads.</p>
            <Link href="/account">Open My Orders &amp; Downloads<span aria-hidden="true"> →</span></Link>
            <Link href="/vault" className={styles.vault}>Open the Customer Vault</Link>
          </article>
        </section>
      </MachineHousing>
    </main>
  );
}
