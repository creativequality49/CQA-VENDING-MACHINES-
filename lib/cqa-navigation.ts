// Public discovery stays separate from authenticated customer and owner tools.
export const CQA_CABINET_DESTINATIONS = [
  { label: "Build My Machine", href: "/onboarding?plan=pro", icon: "＋", featured: true, action: "Open the machine builder", description: "Start a free branded storefront preview. No payment to explore." },
  { label: "Marketplace", href: "/marketplace", icon: "▦", action: "Browse the marketplace", description: "Shop merchant storefronts, browse digital products or explore example machines." },
  { label: "Pricing", href: "/pricing", icon: "＄", action: "Compare pricing", description: "Compare machine plans and explore optional AI workers and automation packages." },
  { label: "My Dashboard", href: "/workspace", icon: "▤", action: "Choose your dashboard", description: "Manage your business machine, or open your orders and downloads as a customer." },
] as const;

export const CQA_PRIMARY_NAV = [
  { label: "Home", href: "/", icon: "⌂" },
  ...CQA_CABINET_DESTINATIONS.slice(1),
] as const;
