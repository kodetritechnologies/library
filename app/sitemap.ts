import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://apnaabhyasindore.com";
  const routes = [
    "",
    "/about",
    "/facilities",
    "/membership",
    "/seats",
    "/gallery",
    "/reviews",
    "/contact",
    "/privacy",
    "/terms",
    "/refund-policy",
  ];
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
