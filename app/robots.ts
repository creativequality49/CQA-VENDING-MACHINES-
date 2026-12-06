import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/account", "/admin", "/api/", "/auth/", "/checkout/", "/dashboard/",
        "/marketplace/library", "/owner/", "/report", "/reset-password", "/vault",
      ],
    },
    sitemap: "https://www.creativequalityaustralia.tech/sitemap.xml",
  };
}
