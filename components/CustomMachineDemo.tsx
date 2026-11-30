"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CqaMachinePreview from "@/components/CqaMachinePreview";
import {
  MACHINE_DEMO_BUILDER_PATH,
  MACHINE_LAYOUT_LABELS,
  MACHINE_OFFER_LAYOUTS,
  writeMachineDemoDraft,
  type MachineDemoOffer,
  type MachineOfferLayout
} from "@/lib/cqa-machine-demo";
import journey from "@/app/journey.module.css";
import styles from "./CustomMachineDemo.module.css";

const accents = [
  { label: "Neon pink", value: "#ff7bd3" },
  { label: "Aqua", value: "#8deaff" },
  { label: "Lilac", value: "#cda9ff" },
  { label: "Gold", value: "#ffe095" }
] as const;

export default function CustomMachineDemo({ id = "custom-machine-demo" }: { id?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [colour, setColour] = useState<string>(accents[0].value);
  const [offerLayout, setOfferLayout] = useState<MachineOfferLayout>("shelves");
  const [offers, setOffers] = useState<MachineDemoOffer[]>([{ name: "", price: "" }]);
  const [transferFailed, setTransferFailed] = useState(false);

  function editOffer(index: number, field: keyof MachineDemoOffer, value: string) {
    setOffers((current) => current.map((offer, position) => position === index ? { ...offer, [field]: value } : offer));
  }

  function continueToBuilder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      writeMachineDemoDraft(window.sessionStorage, { name, colour, offerLayout, offers });
    } catch {
      setTransferFailed(true);
      return;
    }
    router.push(MACHINE_DEMO_BUILDER_PATH);
  }

  return (
    <section id={id} className={`${journey.shell} ${styles.demo}`} aria-labelledby={`${id}-title`}>
      <header className={styles.heading}>
        <h2 id={`${id}-title`}>Design your sample machine</h2>
        <p>Try your brand and arrange the offers customers will see. Continue to the builder to keep your choices.</p>
      </header>
      <div className={styles.stage}>
        <form className={`${journey.tile} ${styles.controls}`} onSubmit={continueToBuilder}>
          <label className={styles.field}>
            <span>Business name</span>
            <input name="business-name" value={name} minLength={2} maxLength={120} placeholder="Your business name" onChange={(event) => setName(event.target.value)} />
          </label>

          <fieldset className={styles.group}>
            <legend>Accent colour</legend>
            <div className={styles.options}>
              {accents.map((accent) => (
                <label key={accent.value} className={styles.option}>
                  <input type="radio" name={`${id}-accent`} checked={colour === accent.value} onChange={() => setColour(accent.value)} />
                  <span className={styles.swatch} style={{ backgroundColor: accent.value }} aria-hidden="true" />
                  <span>{accent.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend>Offer layout</legend>
            <div className={styles.options}>
              {MACHINE_OFFER_LAYOUTS.map((layout) => (
                <label key={layout} className={styles.option}>
                  <input type="radio" name={`${id}-layout`} checked={offerLayout === layout} onChange={() => setOfferLayout(layout)} />
                  <span>{MACHINE_LAYOUT_LABELS[layout]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend>Offers <span className={styles.optional}>(optional)</span></legend>
            {offers.map((offer, index) => (
              <div className={styles.offerFields} key={index}>
                <label className={styles.field}>
                  <span>Offer {index + 1} name</span>
                  <input value={offer.name} maxLength={120} required={Boolean(offer.price)} placeholder="e.g. Initial consultation" onChange={(event) => editOffer(index, "name", event.target.value)} />
                </label>
                <label className={styles.field}>
                  <span>Price in AUD</span>
                  <input type="number" min="0" max="999999" step="0.01" value={offer.price} placeholder="Optional" onChange={(event) => editOffer(index, "price", event.target.value)} />
                </label>
              </div>
            ))}
            {offers.length < 3 && (
              <button className={journey.secondary} type="button" onClick={() => setOffers((current) => current.length < 3 ? [...current, { name: "", price: "" }] : current)}>
                Add an offer
              </button>
            )}
          </fieldset>

          <button className={journey.primary} type="submit">Continue with my design</button>
          {transferFailed && (
            <p role="alert">This browser blocked the transfer. You can still <Link href="/onboarding">open the machine builder</Link> and enter your choices there.</p>
          )}
        </form>
        <CqaMachinePreview name={name} category="Custom machine" description="" location="" offers={offers} colour={colour} offerLayout={offerLayout} compact />
      </div>
    </section>
  );
}
