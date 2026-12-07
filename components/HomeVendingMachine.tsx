"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CQA_ACTIVEWEAR_PREVIEW } from "@/lib/cqa-activewear-preview";
import { CQA_CABINET_DESTINATIONS as destinations, CQA_PRIMARY_NAV } from "@/lib/cqa-navigation";
import styles from "./HomeVendingMachine.module.css";
import neon from "./NeonOffer.module.css";
import type { CabinetShelf } from "@/lib/cqa-cabinet-offers";

const nicheSymbols = [
  "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",
  "M5 3h14v18H5z M8 6h8v9H8z M9 18h6",
  "M6 8h12l2 3v7H4v-7z M12 3v5 M9 13h.01 M15 13h.01 M9 16h6",
  "M3 4h6v6H3z M15 14h6v6h-6z M9 7h9v7 M6 10v7h9",
] as const;

export default function HomeVendingMachine({ shelves }: { shelves: CabinetShelf[] }) {
  const [shelfIndex, setShelfIndex] = useState(0);
  const shelf = shelves[shelfIndex];
  const shelfId = useId();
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
      <div className={styles.machine} data-cqa-cabinet>
        <header className={styles.marquee}>
          <div className={styles.brand}><strong>CQA</strong><span>Creative Quality Australia</span></div>
          <div className={styles.keys} role="group" aria-label="Choose a destination">
            {CQA_PRIMARY_NAV.map(entry => {
              const item = destinations.find(candidate => candidate.href === entry.href);
              return <button key={entry.href} type="button" aria-controls={item ? compartmentId : undefined}
                aria-expanded={item ? item === active : undefined} aria-current={!item && !active ? "page" : undefined}
                onClick={event => { if (item) open(item, event.currentTarget); else setActive(null); }}>{entry.label}</button>;
            })}
          </div>
        </header>
        <div className={styles.cabinet}>
          <aside className={styles.rail} aria-label="Machine controls">
            <div className={styles.railTop} aria-hidden="true"><span/><span/></div>
            <div className={styles.railPlate} aria-hidden="true">CQA<strong>DIGITAL<br/>VENDING</strong></div>
            <div className={styles.mechanism} aria-hidden="true"><span data-selected={Boolean(active)}>{active ? "· ·" : "01"}</span><small>SELECT</small><div className={styles.lights}><i/><i/><i/><i/></div></div>
            <div className={styles.slot} aria-hidden="true"><i/></div>
            <button type="button" className={styles.push} aria-label="Push to browse Marketplace" aria-controls={compartmentId}
              aria-expanded={active === destinations[1]} onClick={event => open(destinations[1],event.currentTarget)}><span aria-hidden="true">◎</span>PUSH</button>

            <span className={styles.status} aria-hidden="true">PREVIEW</span>
          </aside>

          <div className={styles.display}>
            <div className={styles.facade}>
              <h1 id="home-machine-title">Digital vending machine</h1>
              <button className={styles.buildButton} type="button" aria-controls={compartmentId}
                aria-expanded={active === destinations[0]} onClick={event => open(destinations[0],event.currentTarget)}>Build My Machine</button>
            </div>

            <div className={styles.glass} data-cqa-glass>
              <div className={styles.handle} aria-hidden="true"/>
              <div className={styles.offerShelf}>
                <div className={styles.nicheKeys} role="group" aria-label="Vending niches">
                  {shelves.map(({ label }, index) => <button type="button" key={label} aria-controls={shelfId}
                    aria-pressed={shelfIndex === index} onClick={() => setShelfIndex(index)}>{label}</button>)}
                </div>
                <div id={shelfId} className={styles.offers} role="group" aria-label={shelf.label + " offers"}>
                  <div className={styles.nicheTitle}>
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={nicheSymbols[shelfIndex]}/></svg>
                    <div><span>SELECT YOUR OFFER</span><h2>{shelf.label}</h2></div>
                  </div>
                  <p className={styles.shelfNote} aria-live="polite">{shelf.note}</p>
                  <div className={styles.tray}>
                    {shelf.offers.map((offer, column) => (
                      <Link className={styles.offer + " " + neon.card} href={offer.href} key={offer.id} data-cqa-offer-card>
                        <span className={styles.offerNumber} aria-hidden="true">0{column + 1}</span>
                        <strong>{offer.name}</strong>
                        <b>{offer.price}</b>
                        <span>{offer.terms}</span>
                        <small>{offer.contents}</small>
                        <span className={styles.detailsLabel} aria-hidden="true">View details</span>
                      </Link>
                    ))}
                  </div>
                  <Link className={styles.shelfMore} href={shelf.more.href}>{shelf.more.label} →</Link>
                </div>
              </div>
              <div className={styles.shelf} role="group" aria-label="Featured Activewear shelf">
                <div className={styles.activewearBay}>
                  <div className={styles.bayCaption}><strong>CQA Activewear</strong><Link href="/marketplace#cqa-activewear" aria-label="Explore the CQA Activewear preview">Range preview →</Link></div>
                  <div className={styles.tray}>
                    {CQA_ACTIVEWEAR_PREVIEW.slice(0, 3).map(({ name, image }) => (
                      <Link className={styles.pack + " " + neon.card} href="/marketplace#cqa-activewear" key={image} data-cqa-offer-card>
                        <span className={styles.productWindow}><Image src={image} alt="" fill sizes="(max-width: 620px) 22vw, 15vw" unoptimized/></span>
                        <strong>{name}</strong><span>Price TBC</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id={compartmentId} className={styles.compartment} ref={compartment} hidden={!active} tabIndex={-1} role="region" aria-labelledby={`${compartmentId}-title`}>
          {active && <div className={styles.selection} key={active.href}>
            <h2 id={`${compartmentId}-title`}>{active.label}</h2>
            <p>{active.description}</p>
            <div className={styles.actions}>
              <Link className={styles.enter} href={active.href}>{active.action} <span aria-hidden="true">→</span></Link>
              <button className={styles.close} type="button" onClick={close}>Close compartment</button>
            </div>
          </div>}
        </div>
        <footer className={styles.lower}>
          <a className={styles.dispenser} href="#machine-build-demo"><span aria-hidden="true" className={styles.hatchLabel}>Collect</span><span>Try the machine demo <span aria-hidden="true">↓</span></span></a>
          <noscript><nav aria-label="CQA destinations" className={styles.fallbackNav}>
            {CQA_PRIMARY_NAV.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
            <Link href={destinations[0].href}>Build My Machine</Link>
            <Link href="/workers">AI workers</Link><Link href="/automations">Automations</Link>
          </nav></noscript>
        </footer>
      </div>
    </section>
  );
}
