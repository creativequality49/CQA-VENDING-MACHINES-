import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <main className="container cqa-message-page">
      <section className="glass-card cqa-page-intro">
        <h1>Checkout cancelled</h1>
        <p className="small">You left checkout without completing this payment.</p>
        <div className="cqa-message-actions"><Link className="button primary" href="/marketplace">Back to Marketplace</Link><Link className="button ghost" href="/workspace">My Dashboard</Link></div>
      </section>
    </main>
  );
}
