import Link from "next/link";
import styles from "./FloatingProductsDisplay.module.css";

const products = [
  { name: "Premium Chips", price: "$4.50", category: "Snacks" },
  { name: "Sparkling Water", price: "$3.20", category: "Drinks" },
  { name: "Dark Chocolate", price: "$5.00", category: "Snacks" },
  { name: "Energy Drink", price: "$4.80", category: "Drinks" },
  { name: "Protein Bar", price: "$3.90", category: "Healthy" },
  { name: "Iced Tea", price: "$3.50", category: "Drinks" },
];

export default function FloatingProductsDisplay() {
  return (
    <section className={styles.stage} aria-label="CQA floating products display">
      <header className={styles.header}>
        <div className={styles.monogram} aria-hidden="true">
          {/* Simple eucalyptus leaf monogram */}
          <svg viewBox="0 0 40 40" width="36" height="36">
            <path d="M20 4 C28 10 32 20 20 36 C8 20 12 10 20 4Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M20 8 C24 14 26 22 20 32" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" />
          </svg>
        </div>
        <div>
          <span className={styles.brand}>CREATIVE QUALITY AUSTRALIA</span>
          <h1>CQA <em>Vending Machines</em></h1>
          <p>Your business. Inside a machine.</p>
        </div>
      </header>

      <div className={styles.products}>
        {products.map((p, i) => (
          <article key={i} className={styles.card} style={{ animationDelay: `${i * 0.15}s` }}>
            <div className={styles.cardInner}>
              <span className={styles.category}>{p.category}</span>
              <strong>{p.name}</strong>
              <span className={styles.price}>{p.price}</span>
            </div>
          </article>
        ))}
      </div>

      <footer className={styles.panel}>
        <div className={styles.tabs}>
          <button className={styles.tabActive}>Snacks</button>
          <button>Drinks</button>
          <button>Healthy</button>
        </div>
        <Link href="/marketplace" className={styles.select}>
          Select & Explore →
        </Link>
      </footer>
    </section>
  );
}
