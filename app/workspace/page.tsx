import Link from "next/link";

export const metadata = {
  title: "My Dashboard | Creative Quality Australia",
  description: "Open the dashboard for your business machine, or find your CQA orders and downloads.",
};

export default function BusinessWorkspacePage() {
  return (
    <main className="container cqa-titanium" style={{ paddingTop: "2rem", paddingBottom: "7rem" }}>
      <header className="glass-card" style={{ padding: "clamp(1.25rem,4vw,2.5rem)", marginBottom: "1rem" }}>
        <span className="eyebrow">CREATIVE QUALITY AUSTRALIA</span>
        <h1>My Dashboard</h1>
        <p>Choose what you want to manage. Sign in to see your own account information.</p>
      </header>
      <section className="grid grid-2" aria-label="Choose your dashboard">
        <article className="glass-card" style={{ padding: "1.5rem" }}>
          <span className="eyebrow">FOR BUSINESS OWNERS</span>
          <h2>My Business</h2>
          <p>Manage your machine, products, orders, automations and billing.</p>
          <Link className="button primary" href="/owner/dashboard">Open Business Dashboard</Link>
        </article>
        <article className="glass-card" style={{ padding: "1.5rem" }}>
          <span className="eyebrow">FOR CUSTOMERS</span>
          <h2>My Purchases</h2>
          <p>Track your orders and find your purchased digital products.</p>
          <Link className="button ghost" href="/account">Open My Orders &amp; Downloads</Link>
          <p className="small"><Link href="/vault">Already use the Customer Vault?</Link></p>
        </article>
      </section>
    </main>
  );
}
