import Image from "next/image";
import { MachineHousing } from "@/components/MachineHousing";
import { CQA_ACTIVEWEAR_PREVIEW } from "@/lib/cqa-activewear-preview";
import Link from "next/link";
import { getPublicSupabaseClient, DEMO_MACHINES } from "@/lib/cqa-marketplace";
import styles from "./marketplace.module.css";

export const dynamic = "force-dynamic";
type Machine = { id: string; slug: string; title: string; subtitle: string | null; business: { name: string; category: string; description: string | null; location_text: string | null }; offers: { id: string; name: string; image_url: string | null; offer_type: string; price_cents: number | null; currency: string; active?: boolean }[] };

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  let machines: Machine[] = [];
  let unavailable = false;
  try {
    const { data, error } = await getPublicSupabaseClient().from("cqa_machines")
      .select("id,slug,title,subtitle,business:cqa_businesses!inner(name,category,description,location_text),offers:cqa_offers(id,name,image_url,offer_type,price_cents,currency,active)")
      .eq("status", "live").eq("business.status", "live").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    machines = ((data || []) as unknown as Machine[]).map(machine => ({ ...machine, offers: machine.offers.filter(offer => offer.active === true) }));
  } catch { unavailable = true; }
  const filtered = machines.filter(machine => !query || [machine.title, machine.business.name, machine.business.category, ...machine.offers.map(offer => offer.name)].join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <main className={`${styles.page} cqa-titanium cqa-machine-page`}>
    <MachineHousing>
    <header className={`${styles.hero} cqa-page-intro`}><span className={styles.kicker}>CQA VENDING MARKETPLACE</span><h1>Marketplace</h1><p>Browse digital vending machines from independent businesses.</p>
    </header>
    <nav className="cqa-chips" aria-label="Marketplace categories">
      <Link href="/digital-products">Digital Kits</Link>
      <Link href="#cqa-activewear">Activewear</Link>
      <Link href="/workers">AI Workers</Link>
      <Link href="/automations">Automations</Link>
    </nav>
    <section className={styles.results} aria-label="Published merchant machines"><form className={styles.search} action="/marketplace"><label htmlFor="marketplace-search">Find a business, product or industry</label><div><input id="marketplace-search" name="q" defaultValue={query} maxLength={120} placeholder="Search machines and products" /><button className={styles.button}>Search</button></div></form>
      {unavailable ? <div className={styles.empty} role="status"><h2>We couldn’t load the marketplace.</h2><p>Please try again shortly. Example machines below are demonstrations, not purchasable stock.</p><Link href="/marketplace">Try again →</Link></div> : filtered.length === 0 ? <div className={styles.empty}><h2>{query ? "No matching machines yet." : "The first merchant machines are being prepared."}</h2><p>{query ? "Try another business or product name." : "Published stores will appear here. We keep examples separate from live merchant offers."}</p><Link href={query ? "/marketplace" : "/onboarding"}>{query ? "Clear search →" : "Start your machine →"}</Link></div> : <div className={styles.grid}>{filtered.map(machine => <article key={machine.id} className={`${styles.card} cqa-mini-machine`}><span className={styles.kicker}>{machine.business.category}</span><h2>{machine.business.name}</h2><p>{machine.subtitle || machine.business.description}</p><div className={styles.products}>{machine.offers.slice(0,4).map(offer => <div key={offer.id}>{offer.image_url ? <div role="img" aria-label={offer.name} className={styles.productImage} style={{backgroundImage:`url(${JSON.stringify(offer.image_url)})`}} /> : <span className={styles.placeholder}>No product photo</span>}<strong>{offer.name}</strong><small>{offer.price_cents === null ? "Enquire for pricing" : new Intl.NumberFormat("en-AU", {style:"currency", currency:offer.currency.toUpperCase()}).format(offer.price_cents / 100)}</small></div>)}</div><p className={styles.meta}>{machine.offers.length} active offers · {machine.business.location_text || "Online"}</p><Link className={styles.button} href={`/machine/${encodeURIComponent(machine.slug)}`}>Enter machine →</Link></article>)}</div>}
    </section>
    <section className={styles.categories} aria-labelledby="shop-categories-title">
      <h2 id="shop-categories-title">More from CQA</h2>
      <nav aria-label="Shop categories" className={styles.exampleLinks}>
        <Link href="/digital-products"><Image src="/images/cqa-offers/creator-studio.webp" alt="" width={180} height={120} unoptimized/>Digital products <span>Browse →</span></Link>
        <Link href="/machines"><Image src="/images/cqa-offers/storefront.webp" alt="" width={180} height={120} unoptimized/>Machine collection <span>Explore →</span></Link>
      </nav>
    </section>
    <section id="cqa-activewear" className={styles.activewear} aria-labelledby="activewear-preview-title">
      <span className={styles.kicker}>CQA BRAND PREVIEW</span>
      <h2 id="activewear-preview-title">CQA Activewear</h2>
      <p>Get a first look at the planned CQA-branded gym wear and accessories range. Designs are illustrative. Products are not yet available to order.</p>
      <ul className={styles.activewearGrid} aria-label="Activewear design concepts">
        {CQA_ACTIVEWEAR_PREVIEW.map(({ name, image, colour }) => (
          <li key={image}>
            <div className={styles.activewearImage}>
              <Image src={image} alt="" fill sizes="(max-width: 640px) 44vw, 22vw" unoptimized />
            </div>
            <strong>{name}</strong><span>{colour}</span>
          </li>
        ))}
      </ul>
      <Link className={styles.button} href="/contact?service=cqa-activewear">Ask about CQA Activewear →</Link>
    </section>
    <section className={styles.examples}><span className={styles.kicker}>EXPLORE THE EXPERIENCE</span><h2>Example machines</h2><p>Design demonstrations only. These businesses and offers do not accept payment.</p><div className={styles.exampleLinks}>{DEMO_MACHINES.map(machine => <Link className="cqa-mini-machine" key={machine.id} href={`/machine/${machine.slug}`}>{machine.business.name}<span>Demo →</span></Link>)}</div></section>
    </MachineHousing>
  </main>;
}
