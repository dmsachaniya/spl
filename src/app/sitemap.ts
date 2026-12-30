import type { MetadataRoute } from "next";
import { league } from "@/data/league";
import { teams } from "@/data/teams";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/teams", "/fixtures", "/sponsors", ...teams.map((t) => `/teams/${t.slug}`)].map((path) => ({ url: league.url + path }));
}
