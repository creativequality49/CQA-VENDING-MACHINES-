import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.creativequalityaustralia.tech";

  return [
    { url: baseUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/marketplace`, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/machines`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/pricing`, changeFrequency: "monthly", priority: 0.85 },
    { url: `${baseUrl}/workers`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/automations`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/lead-machine`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/quiz`, changeFrequency: "monthly", priority: 0.75 },
    { url: `${baseUrl}/digital-products`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/workspace`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.65 },
    { url: `${baseUrl}/onboarding`, changeFrequency: "monthly", priority: 0.65 },
  ];
}
