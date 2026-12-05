import Link from "next/link";
import MachineArtwork from "@/components/MachineArtwork";
import StorefrontExample from "@/components/StorefrontExample";
import { CQA_PLANS } from "@/lib/cqa-marketplace";

export const metadata = {
  title: "Digital vending machines",
  description: "Explore CQA vending machines for businesses and creators, with options for products, services, bookings and memberships.",
  alternates: { canonical: "/machines" },
};

const collection = [
  {kind:"beauty" as const, plan:"pro", name:"The Business Machine", tag:"SERVICES · BOOKINGS · MEMBERSHIPS", description:"For the local expert, the growing studio and the service business ready for a clearer customer experience.", details:["Services and booking enquiries","Your brand, imagery and business details","Three AI draft workers included"]},
  {kind:"creator" as const, plan:"starter", name:"The Creator Machine", tag:"DIGITAL OFFERS · CONTENT · ENQUIRIES", description:"Bring your ideas and offers together in a storefront that feels like your brand.", details:["Four selling slots to start","Guided setup and owner workspace","Individual draft workers available as add-ons"]},
  {kind:"business" as const, plan:"elite", name:"The Enterprise Machine", tag:"MORE CAPACITY · GUIDED IMPLEMENTATION", description:"For a broader catalogue, more connected tools and a business that needs extra setup support.", details:["Expanded selling and integration capacity","Three AI draft workers included","Priority CQA review and launch support"]}
];
export default function MachinesPage(){
return <main className="studio-page cqa-titanium"><header className="studio-wrap studio-collection-hero"><div><span className="studio-kicker">THE CQA COLLECTION</span><h1>A machine for<br/><em>your next move.</em></h1><p className="studio-lead">Choose your direction. Bring your brand. Explore what your business could become.</p><div className="studio-actions"><a href="#collection" className="studio-button">Find my machine ↓</a><Link href="/pricing" className="studio-button-secondary">Compare plans</Link></div></div><MachineArtwork variant="scene" priority/></header>
<section className="studio-wrap studio-section" id="collection"><div className="studio-section-head"><div><span className="studio-kicker">THREE WAYS TO START</span><h2>Your storefront.<br/>With a purpose.</h2></div><p>Every machine starts with your business details. These example layouts show different ways to present an offer.</p></div><div className="studio-collection">{collection.map(item=>{const plan=CQA_PLANS.find(p=>p.key===item.plan)!;return <article className="studio-collection-card" key={item.plan}><StorefrontExample kind={item.kind}/><div className="studio-collection-copy"><span className="studio-kicker">{item.tag}</span><h2>{item.name}</h2><p>{item.description}</p><ul>{item.details.map(detail=><li key={detail}>{detail}</li>)}</ul><div className="studio-collection-cost"><b>${plan.price}<small> AUD / month</small></b><span>{plan.fee}% CQA sale fee + Stripe processing</span></div><div className="studio-actions"><Link className="studio-button" href={`/onboarding?plan=${plan.key}`}>Preview {plan.name} →</Link><Link className="studio-text-link" href="/pricing">Full plan details →</Link></div></div></article>})}</div></section>
<section className="studio-wrap studio-final"><div><span className="studio-kicker">A THOUGHTFUL START</span><h2>Your idea.<br/><em>Our guidance.</em></h2><p>Want help shaping your offers, branding or setup? Tell us what you are building.</p></div><Link href="/contact?service=premium-setup" className="studio-button">Discuss my setup →</Link></section></main>;
}
