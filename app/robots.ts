import type { MetadataRoute } from "next";
import { getWedding } from "./lib/supabase";

/** Search engines may list the invitation, but not the admin pages or the cron endpoint. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { siteUrl } = await getWedding();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/management", "/api/"] },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
