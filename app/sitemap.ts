import type { MetadataRoute } from "next"
import { siteOrigin } from "@/lib/seo"

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteOrigin) return []

  const pages = [
    { path: "/", changeFrequency: "weekly" as const, priority: 1 },
    { path: "/map", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/train-status", changeFrequency: "daily" as const, priority: 0.8 },
  ]

  return pages.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, siteOrigin).toString(),
    changeFrequency,
    priority,
  }))
}