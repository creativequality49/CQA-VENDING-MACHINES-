export const MACHINE_OFFER_LAYOUTS = ["shelves", "list"] as const;
export type MachineOfferLayout = (typeof MACHINE_OFFER_LAYOUTS)[number];
export type MachineDemoOffer = { name: string; price: string };

export const MACHINE_LAYOUT_LABELS = {
  shelves: "Shelves",
  list: "List"
} satisfies Record<MachineOfferLayout, string>;

export const MACHINE_DEMO_HANDOFF_KEY = "cqa-machine-demo-handoff-v1";
export const MACHINE_DEMO_BUILDER_PATH = "/onboarding?from=machine-demo";
const handoffLifetimeMs = 10 * 60 * 1000;

type MachineDemoDraft = {
  name: string;
  colour: string;
  offerLayout: MachineOfferLayout;
  offers: MachineDemoOffer[];
};

export function parseMachineOfferLayout(layout: unknown): MachineOfferLayout {
  return layout === "list" ? "list" : "shelves";
}

function parseDemoOffer(value: unknown): MachineDemoOffer[] {
  if (!value || typeof value !== "object" || !("name" in value) || typeof value.name !== "string") return [];
  const name = value.name.trim().slice(0, 120);
  if (!name) return [];

  const rawPrice = "price" in value && typeof value.price === "string" ? value.price.trim() : "";
  const amount = Number(rawPrice);
  const price = rawPrice && Number.isFinite(amount) && amount >= 0 && amount <= 999999 && Math.round(amount * 100) / 100 === amount
    ? String(amount)
    : "";
  return [{ name, price }];
}

export function writeMachineDemoDraft(storage: Pick<Storage, "setItem">, draft: MachineDemoDraft) {
  storage.setItem(MACHINE_DEMO_HANDOFF_KEY, JSON.stringify({ ...draft, expiresAt: Date.now() + handoffLifetimeMs }));
}

export function takeMachineDemoDraft(storage: Pick<Storage, "getItem" | "removeItem">): MachineDemoDraft | null {
  const raw = storage.getItem(MACHINE_DEMO_HANDOFF_KEY);
  if (!raw) return null;
  storage.removeItem(MACHINE_DEMO_HANDOFF_KEY);

  const draft: unknown = JSON.parse(raw);
  if (!draft || typeof draft !== "object" || !("expiresAt" in draft) ||
      typeof draft.expiresAt !== "number" || draft.expiresAt <= Date.now() ||
      draft.expiresAt > Date.now() + handoffLifetimeMs) return null;

  return {
    name: "name" in draft && typeof draft.name === "string" ? draft.name.trim().slice(0, 120) : "",
    colour: "colour" in draft && typeof draft.colour === "string" && /^#[0-9a-f]{6}$/i.test(draft.colour) ? draft.colour : "#ff7bd3",
    offerLayout: parseMachineOfferLayout("offerLayout" in draft ? draft.offerLayout : undefined),
    offers: "offers" in draft && Array.isArray(draft.offers) ? draft.offers.slice(0, 3).flatMap(parseDemoOffer) : []
  };
}
