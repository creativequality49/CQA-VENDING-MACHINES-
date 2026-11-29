import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FoundersOffers from "./FoundersOffers";
import styles from "./founders.module.css";

export const metadata: Metadata = {
  title: "CQA Founding Members",
  description: "Reserve one of 40 founding places for your CQA digital vending machine. Explore founding packages and follow the Kickstarter campaign.",
  alternates: { canonical: "/founders" },
};

export default function FoundersPage() {
  return (
    <main className={styles.page} data-theme-art>
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>Creative Quality Australia</p>
          <h1>CQA Founding <span>Members</span></h1>
          <p className={styles.lede}>Launch your own digital vending machine and give your products, services and bookings a storefront of their own.</p>
          <div className={styles.heroActions}>
            <a href="#packages" className={styles.primary}>Explore founding packages <span aria-hidden="true">↓</span></a>
            <Link href="/founders/dashboard" className={styles.secondary}>Member dashboard <span aria-hidden="true">↗</span></Link>
          </div>
          <p className={styles.heroNote}>40 founding places across three packages</p>
        </div>
        <div className={styles.visual} aria-hidden="true">
          <div className={styles.machine}>
            <Image
              src="/images/cqa-digital-vending-machine.png"
              alt=""
              fill
              sizes="(max-width: 760px) 78vw, (max-width: 1100px) 39vw, 420px"
              priority
            />
            <div className={styles.scan} />
          </div>
          <div className={styles.display}>
            <span>CQA / DIGITAL VENDING</span>
            <strong>FOUNDING MEMBERS</strong>
            <div className={styles.displayLights}><i /><i /><i /><i /><i /></div>
          </div>
        </div>
      </header>

      <FoundersOffers />

      <section id="preorder-terms" className={styles.disclosure} aria-labelledby="preorder-heading">
        <div>
          <p className={styles.kicker}>Before you reserve or preorder</p>
          <h2 id="preorder-heading">How delivery works</h2>
        </div>
        <dl>
          <div>
            <dt>Free reservations</dt>
            <dd>A reservation costs nothing and requires no card. Your dashboard shows your reservation while CQA prepares for paid preorders.</dd>
          </div>
          <div>
            <dt>Paid preorders</dt>
            <dd>When paid preorders open, Stripe charges the listed AUD price at checkout. Each package is a one-off purchase with a fixed access period. Estimated delivery dates may change as machines are prepared.</dd>
          </div>
          <div>
            <dt>Activation and access</dt>
            <dd>Your access period starts when CQA activates your digital vending machine. Track delivery and activation from your <Link href="/founders/dashboard">member dashboard</Link>.</dd>
          </div>
          <div>
            <dt>Refunds and support</dt>
            <dd>Contact <Link href="/contact?service=support">CQA support</Link> for order or refund help. See the <Link href="/refund-policy">refund policy</Link> for details. Your rights under Australian Consumer Law apply.</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
