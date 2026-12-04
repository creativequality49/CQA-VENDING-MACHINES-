import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.creativequalityaustralia.tech";

  if (process.env.VERCEL_ENV === "preview") return { rules: { userAgent: "*", disallow: "/" } };

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/account",
          "/owner",
          "/api/",
          "/checkout/",
          "/dashboard/",
          "/report/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
