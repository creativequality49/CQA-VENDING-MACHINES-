import Image from "next/image";
import { CQA_ART } from "@/lib/cqa-offer-art";
import Link from "next/link";
import styles from "./workspace.module.css";

export const metadata = {
  title: "My Dashboard | Creative Quality Australia",
  description: "Open the dashboard for your business machine, or find your CQA orders and downloads.",
};

const dashboards = [
  { title: "My Business", copy: "Manage your machine, products, orders, automations and billing.", href: "/owner/dashboard", label: "Open Business Dashboard", image: CQA_ART.machine },
  { title: "My Purchases", copy: "Track orders and find your digital downloads.", href: "/account", label: "Open My Orders & Downloads", image: CQA_ART.prompts },
] as const;

export default function BusinessWorkspacePage() {
  return (
    <main className={styles.workspace}>
      <header className={`${styles.intro} cqa-page-intro`}>
        <span className="eyebrow">CQA ACCOUNT</span>
        <h1>My Dashboard</h1>
        <p>Manage your business or find your purchases. Each area has its own sign-in.</p>
      </header>
      <section className={styles.options} aria-label="Choose your dashboard">
        {dashboards.map(({ title, copy, href, label, image }) => (
          <article className={styles.option} key={title}>
            <div className={styles.art}><Image src={image} fill sizes="(max-width: 640px) 90vw, 40vw" alt="" unoptimized /></div>
            <h2>{title}</h2>
            <p>{copy}</p>
            <Link href={href}>{label}<span aria-hidden="true"> →</span></Link>
          </article>
        ))}
      </section>
      <Link className={styles.vault} href="/vault">Open the Customer Vault</Link>
    </main>
  );
}
