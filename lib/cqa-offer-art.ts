// CQA illustration assets. These are not photographs of purchasable items.
export const CQA_ART = {
  launch: "/images/cqa-offers/launch-kit.webp",
  prompts: "/images/cqa-offers/prompt-vault.webp",
  creator: "/images/cqa-offers/creator-studio.webp",
  machine: "/images/cqa-offers/storefront.webp",
  worker: "/images/cqa-offers/ai-worker.webp",
  automation: "/images/cqa-offers/automations.webp",
} as const;

export function digitalKitArt(id: string) {
  if (id === "creator-prompt-vault") return CQA_ART.prompts;
  if (id === "faceless-income-machine") return CQA_ART.creator;
  return CQA_ART.launch;
}
