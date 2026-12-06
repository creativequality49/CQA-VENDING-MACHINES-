"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CQA_ACTIVEWEAR_PREVIEW } from "@/lib/cqa-activewear-preview";
import { CQA_CABINET_DESTINATIONS as destinations, CQA_PRIMARY_NAV } from "@/lib/cqa-navigation";
import styles from "./HomeVendingMachine.module.css";

const shelves = [
  { title: "Creator shelf", items: [
    { name: "Digital products", href: "/digital-products", icon: "M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8" },
    { name: "AI workers", href: "/workers", icon: "M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5z M19 3v4 M17 5h4" },
    { name: "Machine collection", href: "/machines", icon: "M4 3h16v18H4z M7 6h7v10H7z M16 7h2 M16 10h2 M7 18h11" },
  ] },
  { title: "Business shelf", items: [
    { name: "Automations", href: "/automations", icon: "M4 7h5v5H4z M15 3h5v5h-5z M15 16h5v5h-5z M9 9h3v10h3 M12 9V5h3" },
    { name: "Plans & pricing", href: "/pricing", icon: "M3 5h18v14H3z M3 9h18 M7 15h4 M15 15h2" },
    { name: "Customer vault", href: "/vault", icon: "M5 10h14v11H5z M8 10V7a4 4 0 018 0v3 M12 14v3" },
  ] },
] as const;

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
      <div className={styles.machine}>
        <header className={styles.marquee}>
          <div className={styles.brand}><strong>CQA</strong><span>CREATIVE QUALITY<br/>AUSTRALIA</span></div>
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
            <div className={styles.railBrand} aria-hidden="true"><i>Creative<br/>Quality</i><b>AUSTRALIA</b></div>
            <div className={styles.mechanism} aria-hidden="true"><span>01</span><div className={styles.lights}><i/><i/><i/><i/></div></div>
            <div className={styles.slot} aria-hidden="true"><span>SELECT</span><i/></div>
            <button type="button" className={styles.push} aria-label="Push to browse Marketplace" aria-controls={compartmentId}
              aria-expanded={active === destinations[1]} onClick={event => open(destinations[1],event.currentTarget)}>PUSH</button>
            <div className={styles.collect} aria-hidden="true"><span>COLLECT</span><i/></div>
            <span className={styles.status} aria-hidden="true">PREVIEW</span>
          </aside>

          <div className={styles.display}>
            <div className={styles.hero}>
              <div className={styles.art} aria-hidden="true"/>
              <div className={styles.intro}>
                <span className={styles.eyebrow}>CQA DIGITAL VENDING</span>
                <h1 id="home-machine-title">On <em>demand.</em></h1>
                <p>Creator tools, branded storefronts and digital products. Pick a shelf or build a machine of your own.</p>
                <button className={styles.buildButton} type="button" aria-controls={compartmentId}
                  aria-expanded={active === destinations[0]} onClick={event => open(destinations[0],event.currentTarget)}>Build My Machine</button>
              </div>
              <div className={styles.readout}><span>CQA / 01</span><strong>Pick a shelf.</strong><p>Explore the machine and try the builder before you buy.</p><a href="#machine-build-demo">How it works <span aria-hidden="true">→</span></a></div>
            </div>

            <div className={styles.glass}>
              <div className={styles.glassHeader}><strong>Digital Vending Machines</strong><span>SELECT / EXPLORE</span></div>
              {shelves.map((shelf, i) => (
                <div className={styles.shelf} role="group" aria-label={shelf.title} key={shelf.title}>
                  <span className={styles.shelfId} aria-hidden="true">0{i + 1}</span>
                  <div className={styles.tray}>
                    {shelf.items.map(({ name, href, icon }) => (
                      <Link className={styles.tile} href={href} key={name}>
                        <span>{name}</span>
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={icon}/></svg>
                        <i aria-hidden="true"/>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              <div className={styles.shelf} role="group" aria-label="Featured Activewear shelf">
                <span className={styles.shelfId} aria-hidden="true">03</span>
                <Link className={styles.activewearBay} href="/marketplace#cqa-activewear" aria-label="Explore the CQA Activewear preview">
                  <span className={styles.bayCaption}><strong>CQA Activewear</strong><span>Range preview <span aria-hidden="true">→</span></span></span>
                  <span className={styles.packRow} aria-hidden="true">
                    {CQA_ACTIVEWEAR_PREVIEW.map(({ name, image }) => (
                      <span className={styles.pack} key={image}>
                        <span className={styles.productWindow}><Image src={image} alt="" fill sizes="(max-width: 620px) 21vw, 14vw" unoptimized/></span>
                        <span>{name}</span>
                      </span>
                    ))}
                  </span>
                </Link>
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
          <a className={styles.dispenser} href="#machine-build-demo">Try the machine demo <span aria-hidden="true">↓</span></a>
          <span>CQA / DIGITAL VENDING</span>
          <noscript><nav aria-label="CQA destinations" className={styles.fallbackNav}>
            {CQA_PRIMARY_NAV.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
            <Link href={destinations[0].href}>Build My Machine</Link>
          </nav></noscript>
        </footer>
      </div>
    </section>
  );
}
