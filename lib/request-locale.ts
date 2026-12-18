import { cookies } from "next/headers"
import { LOCALE_COOKIE_KEY, locales, type Locale } from "@/lib/seo-copy"

export async function getRequestLocale(): Promise<Locale> {
  const requestCookies = await cookies()
  if (requestCookies.get("transit-language-explicit")?.value !== "1") return "ja"
  const cookieLocale = requestCookies.get(LOCALE_COOKIE_KEY)?.value
  return locales.find((locale) => locale === cookieLocale) ?? "ja"
}