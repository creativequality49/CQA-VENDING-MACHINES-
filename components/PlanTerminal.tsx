import Link from "next/link";
import styles from "./PlanTerminal.module.css";
type Plan = {key:string;name:string;price:number;fee:number;slots:string;setupMode:string;features:readonly string[]};
export default function PlanTerminal({plans,compact=false}:{plans:readonly Plan[];compact?:boolean}){
 const ordered=[...plans].sort((a,b)=>({elite:0,starter:1,pro:2}[a.key as "elite"|"starter"|"pro"]??3)-({elite:0,starter:1,pro:2}[b.key as "elite"|"starter"|"pro"]??3));
 return <section data-theme-art className={styles.cabinet} aria-label="Machine plan selection">
 <aside className={styles.rail}><strong>CQA</strong><small>DIGITAL VENDING MACHINE</small><div className={styles.steps}>01 · CHOOSE<br/>02 · PREVIEW<br/>03 · REVIEW &amp; LAUNCH</div><a href="#plan-bays" className={styles.tap}>◎<small>TAP TO START</small></a><div className={styles.collect} aria-hidden="true"/></aside>
 <div className={styles.screen}><header className={styles.header}><div><span>SELECT YOUR PLAN</span><h3>Your branded vending machine</h3><p>Preview your machine before paying.</p></div><small>◉ PLAN SELECTOR</small></header>
 <div id="plan-bays" className={styles.tiles}>{ordered.map(p=><article key={p.key} data-plan={p.key} className={styles.tile}><h4>{p.name}</h4><div className={styles.price}><b>${p.price}</b><small>AUD / month</small></div><p>{p.slots}</p><ul>{(compact?p.features.slice(0,5):p.features).map(f=><li key={f}>{f}</li>)}</ul><p className={styles.fee}>{p.fee}% CQA sale fee + Stripe processing</p><Link className={styles.action} href={`/onboarding?plan=${p.key}`}>Preview {p.name} →</Link></article>)}</div>
 <footer className={styles.footer}><span>◇ BRANDED STOREFRONT</span><span>◎ FREE DESIGN PREVIEW</span><span>↗ GUIDED SETUP</span></footer></div></section>;
}