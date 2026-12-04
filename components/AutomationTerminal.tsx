"use client";
import { Children, useEffect, useState, type ReactNode } from "react";
import styles from "./PlanTerminal.module.css";
type Item={id:string;name:string;setup:number;monthly:number};
export default function AutomationTerminal({label,items,children}:{label:string;items:Item[];children:ReactNode}){
 const [selected,setSelected]=useState(0);
 useEffect(()=>{const sync=()=>{const i=items.findIndex(item=>"#"+item.id===window.location.hash);if(i>=0){setSelected(i);requestAnimationFrame(()=>document.getElementById(items[i].id)?.scrollIntoView({block:"start"}));}};sync();window.addEventListener("hashchange",sync);return()=>window.removeEventListener("hashchange",sync);},[items]);
 const money=(n:number)=>"$"+n.toLocaleString("en-AU");
 return <div data-theme-art className={styles.cabinet}><header className={styles.header}>CQA / {label}<span>SELECT YOUR AUTOMATION</span></header>
 <div className={styles.tiles}>{items.map((item,i)=><button type="button" key={item.id} aria-pressed={selected===i} onClick={()=>setSelected(i)} className={styles.tile}><span>{String(i+1).padStart(2,"0")}</span><svg viewBox="0 0 40 52" fill="none" stroke="currentColor" aria-hidden="true"><rect x="4" y="4" width="13" height="13" rx="3"/><rect x="23" y="35" width="13" height="13" rx="3"/><path d="M17 10h13v25M10 17v24h13"/><circle cx="20" cy="26" r="5"/></svg><strong>{item.name}</strong><b>{money(item.setup)}</b><small>AUD setup</small><small>+ {money(item.monthly)}/mo</small></button>)}</div>
 <div className={styles.detail}>{Children.map(children,(child,i)=><div hidden={i!==selected}>{child}</div>)}</div></div>;
}
