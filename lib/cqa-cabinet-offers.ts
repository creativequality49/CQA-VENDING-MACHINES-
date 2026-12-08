import { CQA_ART, digitalKitArt } from "./cqa-offer-art";
import { getProductById } from "./catalog";
import { CQA_AUTOMATION_OFFERS, firstPaymentAud } from "./cqa-automation-catalog";
import { CQA_PLANS, CQA_WORKERS } from "./cqa-marketplace";

export type CabinetOffer = { id: string; name: string; price: string; terms: string; contents: string; image: string; href: string };
export type CabinetShelf = { label: string; note: string; more: { href: string; label: string }; offers: CabinetOffer[] };
export const DIGITAL_KIT_SHELVES = [
  { label: "Creator & business", ids: ["business-launch-kit", "creator-prompt-vault", "faceless-income-machine"] },
  { label: "Money, fitness & wellbeing", ids: ["money-wealth-system", "muscle-growth-system", "anxiety-wellness-system"] },
] as const;

const featuredKitContents: Record<(typeof DIGITAL_KIT_SHELVES)[0]["ids"][number], string> = {
  "business-launch-kit": "Launch guide · offer workbook",
  "creator-prompt-vault": "Prompt library · usage guide",
  "faceless-income-machine": "Brand workbook · 30-day content plan",
};

const aud = (n: number) => "A$" + n.toLocaleString("en-AU");

export function getCabinetShelves(): CabinetShelf[] {
  return [
    {
      label: "Digital kits",
      more: { href: "/digital-products", label: "All digital kits" },
      note: "Listed preview prices · one-time purchase · enquiries only",
      offers: DIGITAL_KIT_SHELVES[0].ids.map(id => {
        const item = getProductById(id);
        if (!item) throw new Error("Missing featured digital kit: " + id);
        return { id, name: item.title.replace(/^CQA /, ""), price: item.priceLabel, terms: "One-time", contents: featuredKitContents[id], image: digitalKitArt(id), href: "/digital-products#" + id };
      }),
    },
    {
      label: "Machine plans",
      more: { href: "/machines", label: "Machine collection" },
      note: "Branded storefront subscriptions · free design preview",
      offers: CQA_PLANS.map(plan => ({
        id: plan.key, name: plan.name, price: aud(plan.price) + "/mo", terms: "First month, then " + aud(plan.price) + "/mo. " + plan.fee + "% CQA sale fee + Stripe processing extra",
        contents: plan.slots + " · " + plan.setupMode, image: CQA_ART.machine, href: "/pricing?plan=" + plan.key + "#plan-selection",
      })),
    },
    {
      label: "AI workers",
      more: { href: "/workers", label: "All AI workers" },
      note: "Starter add-on prices · workers included with Pro and Enterprise",
      offers: CQA_WORKERS.map(([id, name, price, contents]) => ({
        id, name, price: aud(price) + "/mo", terms: "Starter add-on", contents, image: CQA_ART.worker, href: "/workers?role=" + id + "#workers",
      })),
    },
    {
      label: "Automations",
      more: { href: "/automations", label: "All automations" },
      note: "Listed first payment includes setup + month one · confirm availability",
      offers: CQA_AUTOMATION_OFFERS.flatMap(offer => {
        const first = firstPaymentAud(offer);
        if (offer.category !== "package" || first === null || offer.monthlyAud === null) return [];
        return [{
          id: offer.id, name: offer.name, price: aud(first), terms: "First payment · then " + aud(offer.monthlyAud) + "/mo",
          contents: offer.features[0], image: CQA_ART.automation, href: "/automations#" + offer.id,
        }];
      }),
    },
  ];
}
