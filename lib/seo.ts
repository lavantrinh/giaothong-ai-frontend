import type { Metadata } from "next"
import { getLocalizedSeo, type Locale } from "@/lib/seo-copy"

const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim()
const vercelProductionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
const origin = configuredOrigin || (vercelProductionHost
  ? `https://${vercelProductionHost}`
  : process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : undefined)

export const siteOrigin = origin ? new URL(origin).origin : undefined

export function canonicalUrl(pathname: string) {
  return siteOrigin ? new URL(pathname, siteOrigin).toString() : undefined
}

export function createSiteMetadata(locale: Locale): Metadata {
  const home = getLocalizedSeo(locale, "/")
  const title = `${home.title} | MichiFlow`
  const openGraphImage = canonicalUrl("/opengraph-image")
  const twitterImage = canonicalUrl("/twitter-image")

  return {
    metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
    title: { default: title, template: "%s | MichiFlow" },
    description: home.description,
    applicationName: "MichiFlow",
    category: "travel",
    creator: "MichiFlow",
    publisher: "MichiFlow",
    alternates: canonicalUrl("/") ? { canonical: canonicalUrl("/") } : undefined,
    openGraph: {
      type: "website",
      locale: home.openGraphLocale,
      siteName: "MichiFlow",
      title,
      description: home.description,
      url: canonicalUrl("/"),
      images: openGraphImage ? [openGraphImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: home.description,
      images: twitterImage ? [twitterImage] : undefined,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  }
}

export function createWebsiteStructuredData(locale: Locale) {
  const home = getLocalizedSeo(locale, "/")
  const canonical = canonicalUrl("/")

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        ...(canonical ? { "@id": `${canonical}#website`, url: canonical } : {}),
        name: "MichiFlow",
        description: home.description,
        inLanguage: home.languageTag,
      },
      {
        "@type": "WebApplication",
        ...(canonical ? { "@id": `${canonical}#webapp`, url: canonical } : {}),
        name: "MichiFlow",
        description: home.description,
        applicationCategory: "TravelApplication",
        browserRequirements: "Requires JavaScript",
        inLanguage: home.languageTag,
      },
    ],
  }
}

export function createRouteMetadata(pathname: string, locale: Locale): Metadata {
  const page = getLocalizedSeo(locale, pathname)
  const title = page.title
  const brandedTitle = `${title} | MichiFlow`
  const canonical = canonicalUrl(pathname)
  const openGraphImage = canonicalUrl("/opengraph-image")
  const twitterImage = canonicalUrl("/twitter-image")

  return {
    title,
    description: page.description,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title: brandedTitle,
      description: page.description,
      locale: page.openGraphLocale,
      type: "website",
      url: canonical,
      images: openGraphImage ? [openGraphImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: brandedTitle,
      description: page.description,
      images: twitterImage ? [twitterImage] : undefined,
    },
  }
}