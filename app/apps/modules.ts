export type CqaAppModule = {
  id: string;
  title: string;
  description: string;
  href: string;
  action: string;
  access: string;
  note: string;
};

// These destinations belong to this application. Access remains enforced by
// each module; an entry here never grants a subscription or claims readiness.
export const cqaAppModules: CqaAppModule[] = [
  {
    id: "builder", title: "Storefront Builder", href: "/owner/setup", action: "Open builder", access: "Business account",
    description: "Shape your business storefront, branding, offers and customer journey.",
    note: "Start with your business details. AI-assisted builds depend on your plan and available provider."
  },
  {
    id: "marketplace", title: "Vending Marketplace", href: "/marketplace", action: "Explore marketplace", access: "Browse",
    description: "Discover published business machines and explore their products and services.",
    note: "Only available offers can be purchased. Payment and delivery checks still apply."
  },
  {
    id: "account", title: "My Purchases", href: "/account", action: "View my purchases", access: "Customer account",
    description: "Find your orders, submit service briefs and follow progress through delivery.",
    note: "Sign in with the verified account used for your purchase."
  },
  {
    id: "library", title: "Download Library", href: "/marketplace/library", action: "Open my library", access: "Customer account",
    description: "Return to your purchased digital products and protected downloads.",
    note: "Your current purchase access determines which files you can open."
  },
  {
    id: "products", title: "Products & Delivery", href: "/owner/products", action: "Manage products", access: "Business account",
    description: "Manage the products, pricing, stock and delivery details on your machine.",
    note: "Review launch checks and complete delivery details before publishing."
  },
  {
    id: "operations", title: "Merchant Operations", href: "/owner/operations", action: "Open operations", access: "Business account",
    description: "See business readiness and move between your catalogue, orders and dispatch queue.",
    note: "Your business account controls which operations you can access."
  },
  {
    id: "workers", title: "AI Workers", href: "/owner/workers", action: "Open AI workers", access: "Business account",
    description: "Prepare enquiry replies, sales follow-ups and marketing drafts with your business context.",
    note: "An eligible plan or worker subscription and an available AI provider are required. Review drafts before use."
  },
  {
    id: "leads", title: "Lead Tools", href: "/lead-machine", action: "Open lead tools", access: "Access key required",
    description: "Search local businesses by niche and location, then export your results as a CSV.",
    note: "Requires your Lead Machine access key and an available search provider."
  },
  {
    id: "automations", title: "Business Automations", href: "/owner/automations", action: "Manage automations", access: "Business account",
    description: "Configure your business workflows, shared context and automation run history.",
    note: "Connect the services each workflow needs before activating it."
  }
];
