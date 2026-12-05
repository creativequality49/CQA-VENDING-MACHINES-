"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CQA_CABINET_DESTINATIONS as destinations, CQA_PRIMARY_NAV } from "@/lib/cqa-navigation";
import styles from "./HomeVendingMachine.module.css";

export default function HomeVendingMachine() {
  const compartmentId = useId();
  const [active, setActive] = useState<(typeof destinations)[number] | null>(null);
  const compartment = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active) compartment.current?.focus({ preventScroll: true });
  }, [active]);

  function open(item: (typeof destinations)[number], button: HTMLButtonElement) {
    if (item === active) return close();
    opener.current = button;
    setActive(item);
  }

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
            <div className={styles.shelves}>
              <div className={styles.shelfLabels} aria-hidden="true"><span>01 / CQA ACTIVEWEAR</span><span>FEATURED BAY</span></div>
              <Link className={styles.activewearBay} href="/marketplace#cqa-activewear" aria-label="Explore the CQA Activewear preview">
                <div className={styles.packRow} aria-hidden="true">
                  {["tee", "hoodie", "legging", "bottle"].map((kind) => (
                    <span className={styles.pack} data-pack={kind} key={kind}>
                      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                        {kind === "tee" && <path d="m17 8-10 5-4 11 9 3 4-6v19h16V21l4 6 9-3-4-11-10-5c-2 6-12 6-14 0Z"/>}
                        {kind === "hoodie" && <path d="M16 12c1-10 15-10 16 0l8 4 5 20-8 2-4-13v17H15V25l-4 13-8-2 5-20 8-4Zm0 0 8 7 8-7m-12 8v7m8-7v7m-9 3h10l2 5H17l2-5Z"/>}
                        {kind === "legging" && <path d="M15 6h18l2 12-4 24h-6l-1-20-1 20h-6l-4-24 2-12Zm0 6h18"/>}
                        {kind === "bottle" && <path d="M18 5h12v8l5 6v19a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V19l5-6V5Zm0 8h12m-17 9h22m-22 12h22"/>}
                      </svg>
                      <i>CQA</i>
                    </span>
                  ))}
                </div>
                <span className={styles.bayCaption}><strong>CQA Activewear</strong><span>Preview the range ↗</span></span>
              </Link>
              <div className={styles.sampleBay} aria-hidden="true">
                {["Digital products", "Services", "Memberships"].map((label, index) => <span key={label}><b>0{index + 2}</b>{label}</span>)}
              </div>
            </div>
          </div>
          <div className={styles.touchscreen}>
            <div className={styles.screenFrame}>
              <div className={styles.screenHeading}><span>CQA TOUCHSCREEN</span><span aria-hidden="true">●</span></div>
              <div className={styles.keys} role="group" aria-label="Choose a destination">
                {CQA_PRIMARY_NAV.map((entry, index) => {
                  const item = destinations.find((candidate) => candidate.href === entry.href);
                  return <button aria-controls={item ? compartmentId : undefined} aria-expanded={item ? item === active : undefined}
                    aria-current={!item && !active ? "page" : undefined} key={entry.href} type="button"
                    onClick={(event) => { if (item) open(item, event.currentTarget); else setActive(null); }}>
                    <span className={styles.keyCode} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    <span>{entry.label}</span><svg className={styles.arrow} aria-hidden="true" viewBox="0 0 12 12"><path d="M2 10 10 2M4 2h6v6" /></svg>
                  </button>;
                })}
              </div>
              <button className={styles.buildButton} aria-controls={compartmentId} aria-expanded={destinations[0] === active}
                type="button" onClick={(event) => open(destinations[0], event.currentTarget)}>Build My Machine</button>
            </div>
            <div className={styles.hardware} aria-hidden="true"><span /><i /><span /></div>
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
                {CQA_PRIMARY_NAV.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
                <li><Link href={destinations[0].href}>Build My Machine</Link></li>
                <li><Link href="/contact?service=support">Support</Link></li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </section>
  );
}
