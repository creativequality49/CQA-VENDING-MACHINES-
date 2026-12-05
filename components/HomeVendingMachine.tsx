"use client";

import Image from "next/image";
import { CQA_ACTIVEWEAR_PREVIEW } from "@/lib/cqa-activewear-preview";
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
              <span className={styles.eyebrow}>CQA DIGITAL VENDING MACHINE</span>
              <h1 id="home-machine-title">Your business.<br/><em>One machine.</em></h1>
              <p>Give products, services and memberships a storefront of their own.</p>
            </div>
            <div className={styles.shelves}>
              <div className={styles.shelfLabels} aria-hidden="true"><span>01 / FEATURED RANGE</span><span>CONCEPT PREVIEW</span></div>
              <Link className={styles.activewearBay} href="/marketplace#cqa-activewear" aria-label="Explore the CQA Activewear preview">
                <div className={styles.packRow} aria-hidden="true">
                  {CQA_ACTIVEWEAR_PREVIEW.map(({ name, image }, index) => (
                    <span className={styles.pack} key={image}>
                      <span className={styles.productWindow}>
                        <Image src={image} alt="" fill sizes="(max-width: 820px) 27vw, 15vw" unoptimized />
                      </span>
                      <span className={styles.slotLabel}><b>A{index + 1}</b><span>{name}</span></span>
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
              <div className={styles.screenHeading}><span>SELECT A DESTINATION</span><span aria-hidden="true">●</span></div>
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
