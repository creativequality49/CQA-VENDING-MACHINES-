"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatPreviewPrice, previewColours, previewEnquiryUrl, previewProducts,
  previewQuantity, previewSizes, type PreviewProduct,
} from "@/lib/cqa-activewear-preview";
import styles from "./activewear.module.css";

const collections = ["All", "Essentials", "Signature", "Performance", "Accessories"];
const shapes:Record<string,string>={tee:"M40 22 L65 10 L85 20 L105 10 L130 22 L155 55 L130 72 L115 55 L115 150 L55 150 L55 55 L40 72 L15 55 Z",hoodie:"M55 40 Q40 0 85 5 Q130 0 115 40 L145 55 L160 145 L130 150 L115 75 L115 160 L55 160 L55 75 L40 150 L10 145 L25 55 Z",bra:"M45 20 L65 20 Q85 70 105 20 L125 20 L135 105 L120 135 L50 135 L35 105 Z",pants:"M45 10 L125 10 L135 165 L95 165 L85 65 L75 165 L35 165 Z",shorts:"M40 25 L130 25 L145 135 L95 135 L85 80 L75 135 L25 135 Z",bag:"M25 60 Q25 45 45 45 L125 45 Q145 45 145 60 L155 140 L15 140 Z"};

function Sketch({ shape, colour = "#20252d" }: { shape: string; colour?: string }) {
  return <svg viewBox="0 0 170 180" aria-hidden="true" focusable="false">
    <path d={shapes[shape]} fill={colour} stroke="#8793a1" strokeWidth="2" />
    <text x="85" y="58" textAnchor="middle" fontSize="13" fontWeight="bold" fill={colour === "#f5f5f5" ? "#20252d" : "white"}>CQA</text>
  </svg>;
}

export default function Activewear() {
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<PreviewProduct>(previewProducts[0]);
  const [colour, setColour] = useState(previewColours[0]);
  const [size, setSize] = useState("M");
  const [quantityInput, setQuantityInput] = useState("1");
  const quantity = previewQuantity(quantityInput);
  const visibleProducts = previewProducts.filter(product => category === "All" || product.category === category);

  function selectProduct(product: PreviewProduct) {
    setSelected(product);
    setQuantityInput("1");
  }

  function selectCollection(collection: string) {
    setCategory(collection);
    const first = previewProducts.find(product => collection === "All" || product.category === collection);
    if (first) selectProduct(first);
  }

  return <main><div className={styles.kiosk} data-theme-art>
    <header className={styles.header}>
      <strong>CQA <span>ACTIVEWEAR</span> &amp; LIFESTYLE</strong><small>Collection preview · AUD</small>
    </header>
    <p className={styles.notice}>Preparing for launch. Designs and prices are indicative. Supplier availability, sizes and shipping are awaiting confirmation. No payments accepted.</p>
    <div className={styles.body}>
      <nav aria-label="Collections" className={styles.nav}>
        {collections.map(collection => <button key={collection} type="button" aria-pressed={category === collection}
          onClick={() => selectCollection(collection)}>{collection}</button>)}
        <Link href="/machines">Back to machines</Link>
      </nav>
      <section className={styles.grid} aria-label="Product selection">
        {visibleProducts.map(product => <button key={product.id} type="button" aria-pressed={selected.id === product.id}
          onClick={() => selectProduct(product)}>
          <Sketch shape={product.shape} /><strong>{product.name}</strong><span>{formatPreviewPrice(product.priceCents)}</span>
        </button>)}
      </section>
      <section className={styles.detail} aria-label="Selected product">
        <Sketch shape={selected.shape} colour={colour.fill} />
        <h1>{selected.name}</h1><strong>{formatPreviewPrice(selected.priceCents)} AUD</strong>
        <p>Concept preview, not final product photography.</p>
        {selected.category !== "Accessories" && <label>Preferred size
          <select value={size} onChange={event => setSize(event.target.value)}>
            {previewSizes.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>}
        <label>Preferred colour
          <select value={colour.name} onChange={event => {
            const next = previewColours.find(option => option.name === event.target.value);
            if (next) setColour(next);
          }}>
            {previewColours.map(option => <option key={option.name}>{option.name}</option>)}
          </select>
        </label>
        <label>Quantity
          <input type="number" inputMode="numeric" min="1" max="20" step="1" value={quantityInput}
            aria-invalid={quantity === null} aria-describedby={quantity === null ? "quantity-error" : undefined}
            onChange={event => setQuantityInput(event.target.value)} />
        </label>
        {quantity === null ? <>
          <p id="quantity-error" role="status">Enter a whole number from 1 to 20.</p>
          <button type="button" className={styles.cta} disabled>Enquire about this product</button>
        </> : <>
          <p aria-live="polite">Indicative subtotal: {formatPreviewPrice(selected.priceCents * quantity)} (shipping not included)</p>
          <Link className={styles.cta} href={previewEnquiryUrl(selected, colour.name, size, quantity)}>Enquire about this product</Link>
        </>}
      </section>
    </div>
    <footer className={styles.footer}>Planned fulfilment: Printful · Order → Print → Dispatch → Track. Supplier connection pending.</footer>
  </div></main>;
}
