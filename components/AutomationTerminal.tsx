"use client";

import { Children, useEffect, useId, useState, type ReactNode } from "react";
import styles from "./PlanTerminal.module.css";
import neon from "./NeonOffer.module.css";

type Item = { id: string; name: string; first: number; monthly: number; summary: string };
const money = (n: number) => "A$" + n.toLocaleString("en-AU");
const shelfSize = 3;

export default function AutomationTerminal({ label, items, children }: { label: string; items: Item[]; children: ReactNode }) {
  const [selected, setSelected] = useState(0);
  const [start, setStart] = useState(0);
  const shelf = useId();
  const lastStart = Math.max(0, items.length - shelfSize);
  useEffect(() => {
    const sync = () => {
      const i = items.findIndex(item => "#" + item.id === window.location.hash);
      if (i >= 0) {
        setSelected(i);
        setStart(Math.min(i, lastStart));
        requestAnimationFrame(() => document.getElementById(items[i].id)?.scrollIntoView({ block: "start" }));
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [items, lastStart]);

  function move(direction: number) {
    const next = Math.max(0, Math.min(start + direction, lastStart));
    setStart(next);
    if (selected < next || selected >= next + shelfSize) setSelected(direction > 0 ? next : next + shelfSize - 1);
  }

  return <div data-theme-art className={styles.cabinet}>
    <header className={styles.header}>CQA / {label}<span>SELECT YOUR AUTOMATION</span></header>
    <div className={styles.tiles} id={shelf} role="group" aria-label={label + " offer cards"}>
      {items.slice(start, start + shelfSize).map((item, offset) => {
        const i = start + offset;
        return <button type="button" key={item.id} aria-pressed={selected === i} onClick={() => setSelected(i)} className={styles.tile + " " + neon.card} data-cqa-offer-card>
          <span>{String(i + 1).padStart(2, "0")}</span>
          <svg viewBox="0 0 40 52" fill="none" stroke="currentColor" aria-hidden="true"><rect x="4" y="4" width="13" height="13" rx="3"/><rect x="23" y="35" width="13" height="13" rx="3"/><path d="M17 10h13v25M10 17v24h13"/><circle cx="20" cy="26" r="5"/></svg>
          <strong>{item.name}</strong><b>{money(item.first)}</b><small>Setup + month one</small><small>Then {money(item.monthly)}/mo</small><small>{item.summary}</small>
        </button>;
      })}
    </div>
    {lastStart > 0 && <div className={styles.shelfControls}>
      <button type="button" aria-controls={shelf} aria-disabled={start === 0} onClick={() => move(-1)}>‹ Previous</button>
      <span role="status">{start + 1}–{Math.min(start + shelfSize, items.length)} of {items.length}</span>
      <button type="button" aria-controls={shelf} aria-disabled={start === lastStart} onClick={() => move(1)}>Next ›</button>
    </div>}
    <div className={styles.detail}>{Children.map(children, (child, i) => <div hidden={i !== selected}>{child}</div>)}</div>
  </div>;
}
