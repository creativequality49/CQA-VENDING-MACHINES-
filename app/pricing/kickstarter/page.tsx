import type { Metadata } from "next";
import styles from "../pricing.module.css";

export const metadata: Metadata = {
  title: "Kickstarter Backer Rewards",
  description: "View Creative Quality Australia’s three founding backer rewards for its Kickstarter campaign.",
};

const rewards = [
  { pledge: 79, months: 3, places: 25 },
  { pledge: 149, months: 6, places: 10 },
  { pledge: 599, months: 12, places: 5, assisted: true },
];

export default function KickstarterPricingPage() {
  return (
    <main className={`container ${styles.rewards}`}>
      <header>
        <h1>Kickstarter Backer Rewards</h1>
        <p>These founding rewards are exclusive to Kickstarter backers. Pledge through Kickstarter.</p>
        <p>Your access period starts when CQA activates your digital vending machine.</p>
      </header>
      <section className={styles.cards} aria-label="Founding backer reward tiers">
        {rewards.map(({ pledge, months, places, assisted }) => (
          <article key={months} className={`glass-card ${styles.reward}`}>
            <div className="plan-display">
              <strong>${pledge}</strong>
              <small>AUD · one-time pledge</small>
            </div>
            <h2>{months} months of access</h2>
            <p>{places} places</p>
            {assisted && <p>Includes assisted setup and one 60-minute consultation.</p>}
          </article>
        ))}
      </section>
    </main>
  );
}
