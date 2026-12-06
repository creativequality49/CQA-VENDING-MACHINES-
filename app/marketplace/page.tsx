import Image from "next/image";
import Link from "next/link";
import { getPublicSupabaseClient, DEMO_MACHINES, type MarketplaceOffer } from "@/lib/cqa-marketplace";
import styles from "./marketplace.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Marketplace",
  description: "Explore published CQA storefronts for digital products, services, subscriptions and bookings.",
  alternates: { canonical: "/marketplace" },
};

const offerTypes = {
  digital_product: "Digital products",
  physical_product: "Physical products",
  subscription: "Subscriptions",
  service: "Services",
  booking: "Bookings",
  consultation: "Consultations",
  quote: "Quotes",
} satisfies Record<MarketplaceOffer["offer_type"], string>;

const catalogueLimit = 100;
type Filters = { q?: string; category?: string; type?: string };
type Offer = Pick<MarketplaceOffer, "id" | "name" | "image_url" | "offer_type" | "price_cents" | "currency"> & { active: boolean };
type Machine = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  theme: string | null;
  business: { name: string; category: string; description: string | null; location_text: string | null };
  offers: Offer[];
};

function offerPrice(offer: Offer) {
  if (offer.price_cents === null || !/^[a-z]{3}$/i.test(offer.currency)) return "Enquire for pricing";
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: offer.currency.toUpperCase() })
    .format(offer.price_cents / 100);
}

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Filters> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  let machines: Machine[] = [];
  let unavailable = false;

  try {
    const { data, error } = await getPublicSupabaseClient().from("cqa_machines")
      .select("id,slug,title,subtitle,theme,business:cqa_businesses!inner(name,category,description,location_text),offers:cqa_offers(id,name,image_url,offer_type,price_cents,currency,active)")
      .eq("status", "live").eq("business.status", "live").order("created_at", { ascending: false }).limit(catalogueLimit);
    if (error) throw error;
    machines = ((data || []) as unknown as Machine[]).map((machine) => ({
      ...machine,
      offers: machine.offers.filter((offer) => offer.active === true),
    }));
  } catch {
    unavailable = true;
  }

  const categories = [...new Set(machines.map(({ business }) => business.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  const category = typeof params.category === "string" && categories.includes(params.category) ? params.category : "";
  const type = typeof params.type === "string" && Object.hasOwn(offerTypes, params.type) ? params.type : "";
  const search = query.toLocaleLowerCase();
  const filtering = Boolean(search || category || type);
  const matchesSearch = (value: string | null) => value?.toLocaleLowerCase().includes(search);

  const results = machines.flatMap((machine) => {
    if (category && machine.business.category !== category) return [];
    const matchingType = machine.offers.filter((offer) => !type || offer.offer_type === type);
    if (type && matchingType.length === 0) return [];
    const businessFields = [machine.title, machine.business.name, machine.business.category, machine.subtitle, machine.business.description];
    const machineMatches = !search || businessFields.some(matchesSearch);
    const listedOffers = machineMatches
      ? matchingType
      : matchingType.filter((offer) => matchesSearch(offer.name));
    if (!machineMatches && !listedOffers.length) return [];
    return [{ machine, listedOffers }];
  });

  return (
    <main>
      <div className={styles.page} data-theme-art>
        <div className={styles.content}>
          <header className={styles.hero}>
            <h1>Explore the <em>Marketplace</em></h1>
            <p>Browse published vending machines for products, subscriptions and services from independent businesses.</p>
            <div className={styles.heroLinks}>
              <Link className={styles.button} href="/digital-products">Shop CQA digital products</Link>
              <Link className={styles.textLink} href="/activewear">CQA Activewear ›</Link>
              <Link className={styles.textLink} href="/owner/products">Manage my products <span aria-hidden="true">›</span></Link>
            </div>
          </header>

          <section aria-labelledby="published-machines">
            <h2 id="published-machines">Published merchant machines</h2>
            {!unavailable && (
              <form className={styles.filters} action="/marketplace" key={JSON.stringify([query, category, type])}>
                <label>Search machines and products<input name="q" defaultValue={query} maxLength={120} type="search" /></label>
                <label>Business category
                  <select name="category" defaultValue={category}>
                    <option value="">All categories</option>
                    {categories.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label>Offer type
                  <select name="type" defaultValue={type}>
                    <option value="">All offer types</option>
                    {Object.entries(offerTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <button type="submit" className={styles.button}>Search</button>
              </form>
            )}

            {unavailable ? (
              <div className={styles.empty} role="status">
                <h3>We couldn’t load the marketplace.</h3>
                <p>Try again shortly or explore the example machines below.</p>
                <a className={styles.textLink} href="/marketplace">Try again</a>
              </div>
            ) : (
              <>
                <div className={styles.results}>
                  <p role="status">{results.length} {results.length === 1 ? "machine" : "machines"} shown
                    {machines.length === catalogueLimit && ` · Searching the ${catalogueLimit} most recent machines`}
                  </p>
                  {filtering && <Link className={styles.textLink} href="/marketplace">Clear filters</Link>}
                </div>
                {results.length === 0 ? (
                  <div className={styles.empty}>
                    <h3>{filtering ? "No matching machines" : "The first merchant machines are being prepared."}</h3>
                    <p>{filtering ? "Try a different search or change the category or offer type." : "Published storefronts will appear here as businesses launch."}</p>
                    {!filtering && <Link className={styles.textLink} href="/onboarding">Start your machine</Link>}
                  </div>
                ) : (
                  <div className={styles.grid}>
                    {results.map(({ machine, listedOffers }) => (
                      <article key={machine.id} className={styles.card} data-machine-theme={machine.theme}>
                        <span className={styles.category}>{machine.business.category}</span>
                        <h3>{machine.business.name}</h3>
                        {(machine.subtitle || machine.business.description) && <p>{machine.subtitle || machine.business.description}</p>}
                        {listedOffers.length > 0 && (
                          <ul className={styles.products}>
                            {listedOffers.slice(0, 4).map((offer) => (
                              <li key={offer.id}>
                                {offer.image_url && (
                                  <span className={styles.productImage}>
                                    <Image src={offer.image_url} alt="" fill unoptimized sizes="(max-width: 680px) 45vw, 240px" />
                                  </span>
                                )}
                                <strong>{offer.name}</strong>
                                <small>{offerPrice(offer)}</small>
                              </li>
                            ))}
                          </ul>
                        )}
                        <p className={styles.meta}>{machine.offers.length} active {machine.offers.length === 1 ? "offer" : "offers"} · {machine.business.location_text || "Online"}</p>
                        <Link className={styles.button} href={`/machine/${encodeURIComponent(machine.slug)}`}>Enter machine <span aria-hidden="true">›</span></Link>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          <section className={styles.examples} aria-labelledby="example-machines">
            <h2 id="example-machines">Example machines</h2>
            <p>Try a sample storefront. Purchases are unavailable in demos.</p>
            <ul className={styles.exampleLinks}>
              {DEMO_MACHINES.map((machine) => (
                <li key={machine.id}>
                  <Link href={`/machine/${machine.slug}`} data-machine-theme={machine.theme}>
                    {machine.business.name}<span aria-hidden="true">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
