import Link from "next/link";
import Image from "next/image";
import { readActivewearCatalogue } from "@/lib/cqa-printful-catalogue";
import styles from "./retail.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "CQA Activewear", description: "Explore the CQA sportswear collection and get help with sizing, shipping and returns.", alternates: { canonical: "/activewear" } };

export default async function ActivewearPage() {
  const { status, products } = await readActivewearCatalogue();
  return <main data-theme-art className={styles.store}>
    <header><div><small>CREATIVE QUALITY AUSTRALIA</small><h1>CQA<br/>Activewear</h1>
      <p>Sportswear and fitness accessories from CQA.</p>
      <Link href="/contact?service=activewear">Ask about the collection ›</Link></div>
      <Image src="/images/scarlett-may-activewear.png" width={640} height={640} alt="CQA activewear collection artwork" /></header>
    <section><h2>Collection</h2>
      {products.length === 0 ? <p role="status">{status === "unavailable" ? "We couldn’t load the collection. Please try again later." : "The collection is being prepared. Contact CQA for launch and sizing enquiries."}</p> :
        products.map(p => <article key={p.id}>
          {p.image && <img src={p.image} alt="" loading="lazy" />}
          <div><h3>{p.name}</h3><ul>{p.variants.map(v => <li key={v.id}>{v.name} · A${v.retail_price}{v.availability_status === "discontinued" ? " · Discontinued" : ""}</li>)}</ul>
          <p>Confirm availability, shipping and fit with CQA before ordering.</p>
          <Link href={"/contact?service="+encodeURIComponent("Activewear enquiry: "+p.name)}>Product enquiry ›</Link></div>
        </article>)}
    </section><nav aria-label="Retail assistance"><Link href="/account">Track an existing order</Link><Link href="/refund-policy">Returns policy</Link><Link href="/marketplace">Marketplace</Link></nav>
  </main>;
}
