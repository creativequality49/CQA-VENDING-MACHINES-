"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./HomeVendingMachine.module.css";

const destinations = [
  { label: "Explore Marketplace", href: "/marketplace", action: "Browse the marketplace", description: "Find published storefronts and see what businesses offer." },
  { label: "Build My Machine", href: "/onboarding?plan=pro", featured: true, action: "Open the machine builder", description: "Start a free preview of a digital storefront for your own business." },
  { label: "AI Workforce", href: "/workers", action: "Explore the AI workforce", description: "Explore draft assistants for reception, sales and marketing." },
  { label: "Automations", href: "/automations", action: "View automations", description: "See workflows for work such as following up leads and managing orders." },
  { label: "Digital Products", href: "/digital-products", action: "Browse digital products", description: "Browse the catalogue of downloadable products." },
  { label: "Business Solutions", href: "/machines", action: "View business solutions", description: "Find a machine for service bookings, digital offers or retail." },
  { label: "Pricing", href: "/pricing", action: "Compare pricing", description: "Compare CQA plans, inclusions and setup options." },
  { label: "My Dashboard", href: "/owner/dashboard", action: "Open my dashboard", description: "Sign in to manage your machines, orders and account." },
] as const;

export default function HomeVendingMachine() {
  const compartmentId = useId();
  const [active, setActive] = useState<(typeof destinations)[number] | null>(null);
  const compartment = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active) compartment.current?.focus({ preventScroll: true });
  }, [active]);

  function close() {
    setActive(null);
    opener.current?.focus();
  }

  return (
    <section className={styles.stage} data-theme-art aria-labelledby="home-machine-title" onKeyDown={(event) => {
      if (event.key === "Escape" && active) close();
    }}>
      <div className={styles.machine} data-open={Boolean(active)}>
        <header className={styles.marquee}>
          <div className={styles.brand}><strong>CQA<span>.</span></strong><span>CREATIVE QUALITY AUSTRALIA</span></div>
          <span className={styles.model}>DIGITAL VENDING<span aria-hidden="true"> / </span>01</span>
        </header>
        <div className={styles.cabinet}>
          <div className={styles.display}>
            <div className={styles.intro}>
              <span className={styles.eyebrow}>YOUR DIGITAL STOREFRONT</span>
              <h1 id="home-machine-title">Your business.<br/><em>One machine.</em></h1>
              <p>Give products, services and memberships a storefront of their own.</p>
            </div>
            <div className={styles.shelf} aria-hidden="true">
              <span><svg viewBox="0 0 40 40"><path d="m20 5 13 7.5v15L20 35 7 27.5v-15L20 5Zm0 15 13-7.5M20 20 7 12.5M20 20v15m-6.5-26 13 7.5"/></svg><i>01</i>Products</span>
              <span><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14"/><path d="M20 12v8l5 3m-5-7h.01"/></svg><i>02</i>Services</span>
              <span><svg viewBox="0 0 40 40"><rect x="6" y="10" width="28" height="20" rx="3"/><circle cx="14" cy="18" r="2"/><path d="M10 24h8m5-7h7m-7 6h5"/></svg><i>03</i>Memberships</span>
            </div>
          </div>
          <div className={styles.touchscreen}>
            <div className={styles.screenHeading}><span>SELECT A DESTINATION</span><span aria-hidden="true">●</span></div>
            <div className={styles.keys} role="group" aria-label="Choose a destination">
              {destinations.map((item, index) => (
                <button aria-controls={compartmentId} aria-expanded={item === active} key={item.href} type="button"
                  className={"featured" in item ? styles.primaryKey : undefined}
                  onClick={(event) => {
                    if (item === active) {
                      close();
                      return;
                    }
                    opener.current = event.currentTarget;
                    setActive(item);
                  }}>
                  <span className={styles.keyCode} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span>{item.label}</span><svg className={styles.arrow} aria-hidden="true" viewBox="0 0 12 12"><path d="M2 10 10 2M4 2h6v6" /></svg>
                </button>
              ))}
            </div>
          </div>
          <div className={styles.door} aria-hidden="true"><span /></div>
          <div id={compartmentId} className={styles.compartment} ref={compartment} hidden={!active} tabIndex={-1} role="region" aria-labelledby={`${compartmentId}-title`}>
            {active && (
              <div className={styles.selection} key={active.href}>
                <h2 id={`${compartmentId}-title`}>{active.label}</h2>
                <p>{active.description}</p>
                <div className={styles.actions}>
                  <Link className={styles.enter} href={active.href}>{active.action} <span aria-hidden="true">↗</span></Link>
                  <button className={styles.close} type="button" onClick={close}>Close compartment</button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className={styles.lower}>
          <a className={styles.dispenser} href="#machine-build-demo">Try the machine demo <span aria-hidden="true">↓</span></a>
          <details>
            <summary>Browse destination links</summary>
            <nav aria-label="CQA destinations">
              <ul>
                {destinations.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
                <li><Link href="/vault">Digital vault</Link></li>
                <li><Link href="/workspace">Business workspace</Link></li>
                <li><Link href="/contact?service=support">Support</Link></li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </section>
  );
}
