"use client";
import { useState } from "react";
import Image from "next/image";
import { CQA_ART } from "@/lib/cqa-offer-art";
import Link from "next/link";
import neon from "./NeonOffer.module.css";
import styles from "./PlanTerminal.module.css";
type Plan = {key:string;name:string;price:number;fee:number;slots:string;setupMode:string;features:readonly string[]};
export default function PlanTerminal({plans,compact=false,initialPlan}:{plans:readonly Plan[];compact?:boolean;initialPlan?:string}){
 const [selected,setSelected]=useState(plans.some(p => p.key === initialPlan) ? initialPlan! : "pro");
 const plan=plans.find(p=>p.key===selected) ?? plans[0];
 return <section id={compact ? undefined : "plan-selection"} data-theme-art className={styles.cabinet} aria-label="Machine plan selection">
 <header className={styles.header}>CQA / MACHINE SELECTION <span>SELECT YOUR PLAN</span></header>
 <div className={styles.tiles}>{plans.map((p,i)=><button type="button" key={p.key} aria-pressed={p.key===plan.key} onClick={()=>setSelected(p.key)} className={styles.tile + " " + neon.card} data-cqa-offer-card data-tone={p.key}>
 <span>A0{i+1}</span><Image className={styles.cardArt} src={CQA_ART.machine} alt="" width={130} height={84} unoptimized /><strong>{p.name}</strong><b>${p.price}</b><small>AUD / month</small><small>{p.slots}</small></button>)}</div>
 <div className={styles.detail} aria-live="polite"><h3>{plan.name} · {plan.setupMode}</h3><p><strong>Included</strong></p><ul>{(compact?plan.features.slice(1,4):plan.features).map(f=><li key={f}>{f}</li>)}</ul><p><strong>First payment:</strong> A${plan.price} AUD for month one. This monthly plan has no setup fee.</p><p><strong>Ongoing:</strong> A${plan.price} AUD every month after that.</p><p><strong>Extra fees:</strong> {plan.fee}% CQA sale fee on your sales, plus Stripe payment-processing fees. These are not included in the plan price.</p><Link className={styles.action} href={`/onboarding?plan=${plan.key}`}>Preview {plan.name} →</Link></div>
 </section>;
}
