import Link from "next/link";
import PlanTerminal from "@/components/PlanTerminal";
import styles from "./titanium-machine.module.css";
import StorefrontExample from "@/components/StorefrontExample";
import WorkerShowcase from "@/components/WorkerShowcase";
import MachineBuildDemo from "@/components/MachineBuildDemo";
import { CQA_PLANS, DEMO_MACHINES, formatAud } from "@/lib/cqa-marketplace";

const steps = [
  ["01", "Choose your direction", "A creator brand, a local service or a business with more to offer. Start with the machine that fits."],
  ["02", "Make it unmistakably yours", "Add your business details, brand colours, logo and offers. See your preview before paying."],
  ["03", "Prepare your customer journey", "Review your offers, payment connection and delivery details in your owner workspace."],
  ["04", "Review, then publish", "Complete the launch requirements and publish your branded storefront when it is ready."]
];

export default function HomePage() {
  return <main className="studio-page">
    <section data-theme-art className={styles.stage} aria-label="CQA digital vending machine">
      <div className={styles.cabinet}>
        <aside className={styles.rail}><strong>CQA</strong><small>DIGITAL VENDING MACHINE</small><div className={styles.railScreen}><span>01 / EXPLORE</span><span>02 / CHOOSE</span><span>03 / PREVIEW</span></div><a href="#kiosk-menu" className={styles.tap}>◎<small>TAP TO START</small></a><div className={styles.collect} aria-hidden="true"/><small>YOUR DIGITAL STOREFRONT</small></aside><div className={styles.display}>
        <header className={styles.heading}>
          <span>CREATIVE QUALITY AUSTRALIA</span>
          <h1>CQA <em>Vending Machines</em></h1>
          <p>Your business. Inside a machine.</p>
        </header>
        <nav id="kiosk-menu" className={styles.bays} aria-label="Explore CQA">
          {[
            ["01", "Build a machine", "Create your free branded preview", "/onboarding?plan=pro", "M4 4h16v16H4z M8 8h8v8H8z"],
            ["02", "Marketplace", "Explore digital offers", "/marketplace", "M3 4h2l3 12h10l3-9H6 M9 20h.01 M18 20h.01"],
            ["03", "AI workforce", "Meet your draft workers", "/workers", "M5 7h14v12H5z M12 3v4 M9 12h.01 M15 12h.01 M9 16h6"],
            ["04", "Automations", "Explore business workflows", "/automations", "M4 4h6v6H4z M14 14h6v6h-6z M10 7h7v7 M7 10v7h7"],
            ["05", "Digital vault", "Explore your digital library", "/vault", "M3 5h18v14H3z M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M12 10v4"],
            ["06", "Machine collection", "Find your starting point", "/machines", "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z"]
          ].map(([code,title,description,href,path]) => <Link key={code} href={href} className={styles.bay}>
            <span className={styles.code}>{code}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
            <strong>{title}</strong><span>{description}</span><span className={styles.arrow} aria-hidden="true">↗</span>
          </Link>)}
        </nav>
        <footer className={styles.terminal}><span>FREE DESIGN PREVIEW · NO PAYMENT TO EXPLORE</span><Link href="/pricing">Compare plans ↗</Link></footer>
      </div></div>
    </section>
    <section className="studio-section studio-wrap" aria-labelledby="activewear-heading" style={{paddingTop:"2rem"}}>
      <div className="studio-section-head"><div><span className="studio-kicker">CQA ORIGINALS / COLLECTION PREVIEW</span><h2 id="activewear-heading">CQA <em>Activewear</em></h2></div><p>Performance wear, branded essentials and member collections. Explore our own retail vending machine.</p></div>
      <div data-theme-art style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:"1rem",alignItems:"center",padding:"1rem",border:"1px solid #706675",borderRadius:"24px",background:"linear-gradient(145deg,#25212a,#08080b 55%)",color:"#fff"}}>
        <Link href="/machine/demo-cqa-activewear" aria-label="Explore CQA Activewear catalogue"><img src="/images/activewear-vending-hero.png" alt="CQA Activewear branded vending machine concept" width={800} height={600} style={{display:"block",width:"100%",height:"auto",borderRadius:"14px"}} /></Link>
        <div><span style={{color:"#ff95d3",fontSize:"12px",letterSpacing:".1em"}}>EXPLORE THE COLLECTION</span><h3 style={{fontSize:"clamp(23px,3vw,36px)",margin:"10px 0"}}>Made for movement.</h3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"8px"}}>{DEMO_MACHINES.find(machine=>machine.slug==="demo-cqa-activewear")?.offers.filter(offer=>offer.offer_type==="physical_product").map((offer,index)=><Link key={offer.id} href="/machine/demo-cqa-activewear" style={{display:"flex",flexDirection:"column",justifyContent:"space-between",gap:"8px",padding:"12px 8px",border:`1px solid ${["#ff79ca","#b4b2be","#5ec8ff"][index%3]}`,borderRadius:"12px",background:"#111016",overflowWrap:"anywhere"}}><strong style={{fontSize:"13px"}}>{offer.name}</strong><span style={{fontSize:"18px",color:["#ff79ca","#e3dfe8","#5ec8ff"][index%3]}}>{offer.price_cents===null?"Enquire":formatAud(offer.price_cents)}</span><small style={{fontSize:"10px",color:"#d5cdd9"}}>Indicative AUD price</small></Link>)}</div>
        <p style={{color:"#c9c1cd",fontSize:"13px",lineHeight:1.6}}>Collection preview only. Stock, supplier fulfilment and shipping are not yet verified. No payments accepted.</p><Link href="/machine/demo-cqa-activewear" className="studio-button" style={{background:"#ff91cf",color:"#140b12"}}>Explore Activewear machine →</Link></div>
      </div>
    </section>
    <div className="studio-feature-strip"><div className="studio-wrap"><span>01 <b>Branded storefront</b></span><span>02 <b>Owner workspace</b></span><span>03 <b>AI draft workers</b></span><span>04 <b>Guided setup</b></span></div></div>

    <section className="studio-section studio-wrap">
      <div className="studio-section-head"><div><span className="studio-kicker">ONE PLATFORM. YOUR KIND OF BUSINESS.</span><h2>Make your next<br/>impression count.</h2></div><p>Give customers something clear to explore, an offer they understand and a simple way to take the next step.</p></div>
      <div className="studio-audience-grid">
        <article className="studio-audience"><StorefrontExample kind="beauty"/><div><span className="studio-kicker">FOR SERVICE BUSINESSES</span><h3>Turn interest into an enquiry.</h3><p>Show treatments, services and memberships with a clear booking or enquiry path.</p><Link href="/onboarding?plan=pro">Design a business machine →</Link></div></article>
        <article className="studio-audience"><StorefrontExample kind="creator"/><div><span className="studio-kicker">FOR CREATORS</span><h3>Give every offer a home.</h3><p>Organise digital offers, memberships and business enquiries around your own brand.</p><Link href="/onboarding?plan=starter">Design a creator machine →</Link></div></article>
      </div>
      <p className="studio-micro">Sample businesses and layouts shown. Digital checkout and customer launch remain subject to verification.</p>
    </section>

    <section className="studio-dark-band"><div className="studio-wrap studio-section"><div className="studio-section-head"><div><span className="studio-kicker">FROM FIRST IDEA TO YOUR FIRST PREVIEW</span><h2>Build with intention.<br/><em>See it take shape.</em></h2></div><Link href="/onboarding" className="studio-text-link">Start your free preview →</Link></div><div className="studio-steps">{steps.map(([number,title,description])=><article key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div><MachineBuildDemo/></div></section>

    <section className="studio-section studio-wrap"><div className="studio-section-head"><div><span className="studio-kicker">A LITTLE MORE HEADSPACE</span><h2>Your business knowledge.<br/><em>Three focused workers.</em></h2></div><p>Prepare replies, follow-ups and marketing copy. You review the drafts and decide what happens next.</p></div><WorkerShowcase compact/><div className="studio-actions"><Link href="/workers" className="studio-button-secondary">Meet your draft workers →</Link></div></section>

    <section className="studio-section studio-wrap studio-plan-section"><div className="studio-section-head"><div><span className="studio-kicker">CLEAR PLANS. ROOM TO GROW.</span><h2>Choose your starting point.</h2></div><Link href="/pricing" className="studio-text-link">Compare every inclusion →</Link></div><PlanTerminal plans={CQA_PLANS} compact/></section>

    <section className="studio-section studio-wrap studio-faq"><div><span className="studio-kicker">A FEW GOOD QUESTIONS</span><h2>Know what<br/>comes next.</h2><Link href="/contact?service=support" className="studio-text-link">Talk to CQA →</Link></div><div>
      <details><summary>Can I try the design before paying?</summary><p>Yes. Use the free questionnaire and preview to see an illustrative storefront with your business details. A preview is not a published or payment-enabled machine.</p></details>
      <details><summary>Will the AI workers run my business automatically?</summary><p>The receptionist, sales and marketing workers prepare drafts using your business information. Customer replies, publishing and commitments remain under your review.</p></details>
      <details><summary>Can customers pay and receive downloads now?</summary><p>Live customer payments remain paused while payment, private delivery and account-isolation verification is completed. Explore the preview or register for assisted early access.</p></details>
      <details><summary>What if I want help with setup?</summary><p>Request premium setup or custom automation support. We will confirm the scope with you before implementation. The optional Pro Launch Package is listed on the pricing page.</p></details>
    </div></section>
    <section className="studio-wrap studio-final"><div><span className="studio-kicker">YOUR NEXT CHAPTER STARTS WITH A PREVIEW</span><h2>Make room for<br/><em>your big idea.</em></h2><p>Design first. Review the details. Take the next step with confidence.</p></div><div><Link href="/onboarding?plan=pro" className="studio-button">Create my free preview →</Link><Link href="/founding-customers" className="studio-text-link">Register for assisted early access →</Link></div></section>
  </main>;
}
