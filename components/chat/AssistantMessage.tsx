"use client"

import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { useEffect, useState } from "react"
import { useI18n, type Locale } from "@/lib/i18n"
import { applySourceTranslations, collectJapaneseSourceText, getAssistantCopy } from "@/lib/assistantEvidence.mjs"
import { BACKEND_URL } from "@/lib/socket"

type SourceTranslation = { locale: string; status: "available" | "unavailable" | "not_needed"; translations: Array<{ original: string; translated: string }> }
const translationRequests = new Map<string, { expiresAt: number; request: Promise<SourceTranslation> }>()

function requestTranslation(content: string, locale: string) {
  const key = JSON.stringify([content, locale])
  const cached = translationRequests.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.request
  const request = fetch(`${BACKEND_URL}/api/chat/translate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: content.slice(0, 6000), locale }), signal: AbortSignal.timeout(8000) })
    .then(async (response) => {
      if (!response.ok) throw new Error("TRANSLATION_UNAVAILABLE")
      const data = await response.json() as SourceTranslation
      if (data.locale !== locale || !["available", "unavailable", "not_needed"].includes(data.status) || !Array.isArray(data.translations) || data.translations.some((item) => typeof item.original !== "string" || typeof item.translated !== "string")) throw new Error("INVALID_TRANSLATION")
      return data
    })
    .catch((): SourceTranslation => {
      console.warn("[Translation] Request unavailable")
      return { locale, status: "unavailable", translations: [] }
    })
  if (translationRequests.size >= 64) translationRequests.delete(translationRequests.keys().next().value!)
  translationRequests.set(key, { expiresAt: Date.now() + 5 * 60 * 1000, request })
  request.then((result) => {
    if (result.status === "unavailable" && translationRequests.get(key)?.request === request) translationRequests.delete(key)
  })
  return request
}

export function AssistantMessage({ content, translationText = content, easyMobilityMode = false, localeOverride }: { content: string; translationText?: string; easyMobilityMode?: boolean; localeOverride?: Locale }) {
  const { locale: currentLocale } = useI18n()
  const locale = localeOverride ?? currentLocale
  const copy = getAssistantCopy(locale)
  const [translated, setTranslated] = useState<{ content: string; result: SourceTranslation } | null>(null)
  const needsTranslation = collectJapaneseSourceText(translationText, locale).length > 0
  const result = translated?.content === content && translated.result.locale === locale ? translated.result : null

  useEffect(() => {
    if (!needsTranslation) return
    let active = true
    requestTranslation(translationText, locale).then((data) => { if (active) setTranslated({ content, result: data }) })
    return () => { active = false }
  }, [content, locale, needsTranslation, translationText])

  const displayed = result ? applySourceTranslations(content, result, locale) : content
  return (
    <div lang={locale} aria-busy={needsTranslation && !result} className={`wrap-break-word ${easyMobilityMode ? "text-base leading-7" : "text-sm leading-6"}`}>
      {needsTranslation && !result && <p role="status" className="mb-2 text-xs text-muted-foreground">{copy.translating}</p>}
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h3: ({ children }) => (
            <h3 className="mb-1.5 mt-3 text-sm font-bold first:mt-0">{children}</h3>
          ),
          p: ({ children }) => (
            <p className="mb-2 whitespace-pre-wrap last:mb-0">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          ul: ({ children }) => (
            <ul className="mb-2 ml-1 space-y-1.5 pl-4 list-disc last:mb-0">
              {children}
            </ul>
          ),
          li: ({ children }) => (
            <li className="pl-0.5 marker:font-semibold marker:text-blue-700 dark:marker:text-blue-300">
              {children}
            </li>
          ),
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-blue-700 underline underline-offset-2 dark:text-blue-300"
            >
              {children}
            </a>
          ),
        }}
      >
        {displayed}
      </ReactMarkdown>
    </div>
  )
}