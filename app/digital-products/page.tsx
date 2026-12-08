import Image from "next/image";
import { MachineHousing } from "@/components/MachineHousing";
import { digitalKitArt } from "@/lib/cqa-offer-art";
import Link from "next/link";
import { getProductById } from "@/lib/catalog";
import { DIGITAL_KIT_SHELVES } from "@/lib/cqa-cabinet-offers";
import neon from "@/components/NeonOffer.module.css";
import "./digital-products.css";

export const metadata = { title: "Digital Kits | CQA", description: "Explore CQA digital kit proposals, listed prices and intended contents. Confirm availability with CQA." };

export default function DigitalProductsPage() {
  return <main className="container cqa-digital-products cqa-machine-page"><MachineHousing>
    <header className="cqa-digital-hero cqa-page-intro"><span className="eyebrow">CQA DIGITAL SOLUTIONS</span><h1>Digital kits</h1><p>Browse the listed kits, prices and intended contents. Availability, final deliverables and private delivery must be confirmed with CQA before purchase.</p><div className="cqa-digital-hero-actions"><Link href="/onboarding" className="button ghost">Build your own machine</Link><Link href="/contact?service=support" className="button ghost">Ask a question</Link></div></header>
    <section aria-labelledby="products-heading"><div className="cqa-digital-section-head"><h2 id="products-heading">Digital kit catalogue</h2><p>Listed contents and prices are a preview. Confirm availability and delivery with CQA before purchasing. This page accepts enquiries only.</p></div>{DIGITAL_KIT_SHELVES.map(({ label, ids }, index) => <section data-theme-art className="cqa-digital-shelf" key={label} aria-labelledby={`kit-shelf-${index}`}>
      <h3 id={`kit-shelf-${index}`}>{label}</h3><div className="cqa-digital-grid">{ids.map((id) => {
      const product = getProductById(id);
      if (!product) throw new Error("Missing catalog kit: " + id);
      return <article className={`cqa-digital-card ${neon.card}`} key={product.id} id={product.id} data-cqa-offer-card><div className="cqa-digital-card-head"><span className="cqa-digital-category">DIGITAL KIT</span><span className="cqa-digital-status">Preparing for launch</span></div><Image src={digitalKitArt(product.id)} alt="" width={180} height={108} className="cqa-digital-art" unoptimized/><h4>{product.title}</h4><b className="cqa-digital-price">{product.priceLabel}</b><p>{product.description}</p><details><summary>Intended contents</summary><ul>{product.deliverables.map((item) => <li key={item}>{item}</li>)}</ul></details><div className="cqa-digital-bottom"><span>One-time listed price · confirm availability and scope before paying</span></div><Link className="cqa-digital-link" href={`/contact?service=digital-kit&product=${encodeURIComponent(product.id)}`}>Enquire about this kit</Link></article>;
    })}</div></section>)}</section>
    <section className="cqa-digital-owner"><h2>Want to sell your own digital products?</h2><p>Preview a branded storefront for your business. Paid digital delivery remains subject to launch verification.</p><Link className="button primary" href="/onboarding">Build My Machine</Link></section>
  </MachineHousing></main>;
}
