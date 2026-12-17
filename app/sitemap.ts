import type { MetadataRoute } from "next";
import { getWedding } from "./lib/supabase";

/** The pages guests open, for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { siteUrl } = await getWedding();
  return [
    { url: new URL("/", siteUrl).href, changeFrequency: "weekly", priority: 1 },
    { url: new URL("/snap", siteUrl).href, changeFrequency: "monthly", priority: 0.5 },
  ];
}
