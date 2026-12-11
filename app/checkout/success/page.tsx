import Link from "next/link";

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ marketplace?: string }> }) {
  const params = await searchParams;
  const marketplace = params.marketplace === "1";
  return (
    <main className="container cqa-message-page">
      <section className="glass-card cqa-page-intro">
        <span className="eyebrow">AFTER CHECKOUT</span>
        <h1>Check your payment status</h1>
        <p className="small">This page doesn’t confirm a payment.</p>
        <p className="small">{marketplace
          ? "If you signed in to buy, open My Purchases with the same account you used at checkout. You can track orders and find digital downloads there after payment is confirmed. If you checked out as a guest, follow the seller’s delivery instructions."
          : "Open your vault using the account you used at checkout. Access appears after payment is confirmed."}</p>
        <p className="small">If it hasn’t appeared yet, wait a moment and check again before making another payment.</p>
        <div className="cqa-message-actions">
          <Link className="button primary" href={marketplace ? "/account" : "/vault"}>{marketplace ? "Open My Purchases" : "Open My Vault"}</Link>
          {marketplace ? <Link className="button ghost" href="/marketplace/library">Digital download library</Link> : null}
        </div>
        {marketplace ? <p><Link href="/marketplace">Return to Marketplace</Link></p> : null}
      </section>
    </main>
  );
}
