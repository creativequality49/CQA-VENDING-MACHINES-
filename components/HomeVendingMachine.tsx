"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./HomeVendingMachine.module.css";

const destinations = [
  { label: "Explore Marketplace", href: "/marketplace", action: "Browse the marketplace", description: "Find published storefronts and see what businesses offer." },
  { label: "Build My Machine", href: "/onboarding", action: "Start my free preview", description: "Design a branded digital storefront and see it take shape before choosing a plan." },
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
  const opener = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (active) compartment.current?.focus();
  }, [active]);

  function close() {
    setActive(null);
    opener.current?.focus();
  }

  return (
    <section className={styles.stage} data-theme-art aria-labelledby="home-machine-title" onKeyDown={(event) => {
      if (event.key === "Escape" && active) {
        event.preventDefault();
        close();
      }
    }}>
      <div className={styles.machine} data-open={Boolean(active)}>
        <header className={styles.intro}>
          <span className={styles.brand}>Creative Quality Australia</span>
          <h1 id="home-machine-title">Your business. <em>Inside a machine.</em></h1>
          <p>Build a branded storefront, browse digital products or discover AI tools for your business.</p>
        </header>
        <div className={styles.touchscreen}>
          <nav className={styles.keys} aria-label="Explore CQA">
            {destinations.map((item) => (
              <Link aria-controls={compartmentId} aria-expanded={item === active} key={item.href} href={item.href} prefetch={false} onClick={(event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                event.preventDefault();
                if (item === active) {
                  close();
                  return;
                }
                opener.current = event.currentTarget;
                setActive(item);
              }}>
                {item.label}<span aria-hidden="true">›</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className={styles.cabinet}>
          <div className={styles.art} aria-hidden="true">
            <Image src="/images/cqa-cabinet-hero.webp" alt="" fill priority unoptimized sizes="(max-width: 760px) 85vw, 52vw" />
          </div>
          <div className={styles.door} aria-hidden="true"><span /></div>
          <div id={compartmentId} className={styles.compartment} ref={compartment} hidden={!active} tabIndex={-1} role="region" aria-labelledby={`${compartmentId}-title`}>
            {active && (
              <div className={styles.selection} key={active.href}>
                <h2 id={`${compartmentId}-title`}>{active.label}</h2>
                <p>{active.description}</p>
                <div className={styles.actions}>
                  <Link className={styles.enter} href={active.href}>{active.action} <span aria-hidden="true">›</span></Link>
                  <button className={styles.close} type="button" onClick={close}>Close compartment</button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className={styles.lower}>
          <span>Free design preview · No payment to explore</span>
          <a href="#machine-build-demo">See how it works <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}
