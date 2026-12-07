"use client";
import { useState } from "react";
import Link from "next/link";
import neon from "./NeonOffer.module.css";
import styles from "./PlanTerminal.module.css";
type Plan = {key:string;name:string;price:number;fee:number;slots:string;setupMode:string;features:readonly string[]};
export default function PlanTerminal({plans,compact=false}:{plans:readonly Plan[];compact?:boolean}){
 const [selected,setSelected]=useState("pro");
 const plan=plans.find(p=>p.key===selected) ?? plans[0];
 return <section data-theme-art className={styles.cabinet} aria-label="Machine plan selection">
 <header className={styles.header}>CQA / MACHINE SELECTION <span>SELECT YOUR PLAN</span></header>
 <div className={styles.tiles}>{plans.map((p,i)=><button type="button" key={p.key} aria-pressed={p.key===plan.key} onClick={()=>setSelected(p.key)} className={styles.tile + " " + neon.card} data-cqa-offer-card>
 <span>A0{i+1}</span><svg viewBox="0 0 40 52" aria-hidden="true" fill="none" stroke="currentColor"><rect x="5" y="2" width="30" height="48" rx="5"/><rect x="10" y="8" width="20" height="28" rx="2"/><path d="M10 17h20M10 26h20M14 43h12"/></svg><strong>{p.name}</strong><b>${p.price}</b><small>AUD / month</small><small>{p.slots}</small></button>)}</div>
 <div className={styles.detail} aria-live="polite"><h3>{plan.name} · {plan.setupMode}</h3><ul>{(compact?plan.features.slice(1,4):plan.features).map(f=><li key={f}>{f}</li>)}</ul><p>{plan.fee}% CQA sale fee + Stripe processing</p><Link className={styles.action} href={`/onboarding?plan=${plan.key}`}>Preview {plan.name} →</Link></div>
 </section>;
}
