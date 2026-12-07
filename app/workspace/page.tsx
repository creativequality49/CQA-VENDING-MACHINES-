import Link from "next/link";
import styles from "./workspace.module.css";

export const metadata = {
  title: "My Dashboard | Creative Quality Australia",
  description: "Open the dashboard for your business machine, or find your CQA orders and downloads.",
};

const dashboards = [
  { title: "My Business", copy: "Manage your machine, products, orders, automations and billing.", href: "/owner/dashboard", label: "Open Business Dashboard", shape: "M4 3h16v18H4z M7 6h7v10H7z M16 7h2 M16 10h2" },
  { title: "My Purchases", copy: "Track orders and find your digital downloads.", href: "/account", label: "Open My Orders & Downloads", shape: "M5 4h14v16H5z M8 9h8 M8 13h8 M8 17h4" },
] as const;

export default function BusinessWorkspacePage() {
  return (
    <main className={styles.workspace}>
      <header className={styles.intro}>
        <h1>My Dashboard</h1>
        <p>Choose a workspace. Sign in to see your own information.</p>
      </header>
      <section className={styles.options} aria-label="Choose your dashboard">
        {dashboards.map(({ title, copy, href, label, shape }) => (
          <article className={styles.option} key={title}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d={shape}/></svg>
            <h2>{title}</h2>
            <p>{copy}</p>
            <Link href={href}>{label}<span aria-hidden="true"> →</span></Link>
          </article>
        ))}
      </section>
      <Link className={styles.vault} href="/vault">Already use the Customer Vault?</Link>
    </main>
  );
}
