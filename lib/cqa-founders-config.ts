export const foundingPackages = [
  { id: "starter", name: "Starter", amountCents: 7900, months: 3, places: 25, assistedSetup: false, consultationMinutes: 0 },
  { id: "growth", name: "Growth", amountCents: 14900, months: 6, places: 10, assistedSetup: false, consultationMinutes: 0 },
  { id: "partner", name: "Partner", amountCents: 59900, months: 12, places: 5, assistedSetup: true, consultationMinutes: 60 },
  { id: "launch-kit", name: "CQA Digital Business Launch Kit", amountCents: 2900, months: 0, places: null, assistedSetup: false, consultationMinutes: 0 }
] as const;

export type FoundingPackageId = typeof foundingPackages[number]["id"];

export function findFoundingPackage(id: unknown) {
  return foundingPackages.find((offer) => offer.id === id);
}

export const foundingDisclosureVersion = "founders-2026-11-v1";
