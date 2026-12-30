import type { MetadataRoute } from "next";
import { league } from "@/data/league";
import { demo } from "@/lib/season";

/** Search engines stay out until the sample details have been replaced. */
export default function robots(): MetadataRoute.Robots {
  if (league.draft || demo) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${league.url}/sitemap.xml` };
}
