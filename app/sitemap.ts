import type { MetadataRoute } from "next";

const publicOrigin = "https://www.creativequalityaustralia.tech";
const publicPages = [
  "/", "/activewear", "/marketplace", "/machines", "/pricing", "/workers", "/automations",
  "/digital-products", "/digital-vending-machine", "/founding-customers",
  "/workspace", "/onboarding", "/lead-machine", "/quiz", "/contact", "/privacy", "/terms",
  "/refund-policy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map((path) => ({ url: new URL(path, publicOrigin).href }));
}
