"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import styles from "./NeonMachine.module.css";

const sections = [
  ["Machine Store", "/machines", "Explore the collection", "Browse branded vending machines and find a format that fits your business."],
  ["Build My Machine", "/onboarding", "Preview my machine", "Choose what you want to offer and open the free builder."],
  ["Digital Kits", "/digital-products", "Browse digital kits", "Explore the digital product catalogue."],
  ["AI Workers", "/workers", "Meet the workers", "Explore reception, sales and marketing draft assistants."],
  ["Automations", "/automations", "Explore automations", "See the workflows available for your business."],
  ["Pricing", "/pricing", "Compare plans", "Review plan costs, features and setup options."],
  ["Workspace", "/workspace", "Open workspace", "Manage your business and your machines."],
  ["Support", "/contact?service=support", "Get support", "Get help with setup or an existing machine."],
] as const;

const offers = [
  "Products", "Services", "Bookings", "Memberships",
] as const;

const palettes = ["Pink + Ice White", "Cyan + Pink", "Ultraviolet + Pink"] as const;

export default function NeonMachine() {
  const [active, setActive] = useState<number | null>(null);
  const [palette, setPalette] = useState(0);
  const [offer, setOffer] = useState<number | null>(null);
  const [guided, setGuided] = useState(false);
  const compartment = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const section = active === null ? null : sections[active];
  const open = active !== null;
  const guide = active === sections.length;

  function select(index: number, trigger?: HTMLButtonElement, suggestion?: number) {
    if (trigger) opener.current = trigger;
    setGuided(suggestion !== undefined);
    setOffer(suggestion ?? null);
    setActive(index);
    requestAnimationFrame(() => compartment.current?.focus());
  }

  function close() {
    setActive(null);
    opener.current?.focus();
  }

  return (
    <section data-theme-art className={styles.stage} aria-label="CQA vending machine" onKeyDown={(event) => { if (event.key === "Escape" && open) close(); }}>
      <div className={styles.machine} data-palette={palette} data-open={open}>
        <h1><strong>CQA</strong><span>Creative Quality Australia</span></h1>
        <nav className={styles.touchscreen} aria-label="Vending machine navigation">
          {sections.map(([label], index) => (
            <button key={label} type="button" aria-controls="neon-compartment" aria-expanded={active === index} onClick={(event) => select(index, event.currentTarget)}>{label}<span aria-hidden="true">›</span></button>
          ))}
          <button className={styles.guide} type="button" aria-controls="neon-compartment" aria-expanded={guide} onClick={(event) => select(sections.length, event.currentTarget)}>✦ Help me choose</button>
          <div className={styles.accountLinks}>
            <Link href="/marketplace/library">Buyer library</Link>
            <Link href="/founding-customers">Early access</Link>
          </div>
          <noscript><ul>{sections.map(([label, href]) => <li key={label}><Link href={href}>{label}</Link></li>)}</ul></noscript>
          <fieldset className={styles.palettes}>
            <legend>Machine lighting</legend>
            {palettes.map((name, index) => <button type="button" key={name} aria-label={name} title={name} aria-pressed={palette === index} onClick={() => setPalette(index)} />)}
          </fieldset>
        </nav>
        <div className={styles.cabinet}>
          <div className={styles.shelves} aria-hidden="true">
            {[0, 1, 2].map((row) => <div className={styles.shelf} key={row}>{sections.slice(row * 2, row * 2 + 2).map(([label]) => <span key={label}>{label}</span>)}</div>)}
          </div>
          <div className={styles.door} aria-hidden="true"><i /></div>
          <div id="neon-compartment" ref={compartment} tabIndex={-1} className={styles.compartment} hidden={!open} role="region" aria-labelledby="neon-compartment-title">
            <button className={styles.close} type="button" onClick={close}>Close compartment</button>
            <h2 id="neon-compartment-title">{guide ? "What are you here to do?" : section?.[0]}</h2>
            {guide ? <div className={styles.choices}>
              <button type="button" onClick={() => select(1, undefined, 2)}>Take bookings</button>
              <button type="button" onClick={() => select(1, undefined, 0)}>Sell products</button>
              <button type="button" onClick={() => select(2)}>Find a digital kit</button>
              <button type="button" onClick={() => select(3)}>Get help with business tasks</button>
            </div> : section && <>
              <p>{guided ? `Start with the ${offers[offer ?? 0].toLowerCase()} option. You can change it before opening the builder.` : section[3]}</p>
              {active === 1 && <div className={styles.choices}>{offers.map((label, index) => <button type="button" key={label} aria-pressed={offer === index} onClick={() => setOffer(index)}>{label}</button>)}</div>}
              <Link className={styles.action} href={active === 1 ? `/onboarding?plan=pro&lighting=${palette}${offer === null ? "" : `&offer=${encodeURIComponent(offers[offer])}`}` : section[1]}>{section[2]} <span aria-hidden="true">→</span></Link>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}
