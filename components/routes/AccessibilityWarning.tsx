"use client"

import { AlertTriangle } from "lucide-react"
import type { AccessibilityInformation, AccessibilityPreferences } from "@/lib/routes"
import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"

export function AccessibilityWarning({
  accessibility,
  preferences,
}: {
  accessibility: AccessibilityInformation
  preferences: AccessibilityPreferences
}) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)
  if (accessibility.status === "available") return null

  const requested = Object.values(preferences).some(Boolean)
  const message = accessibility.status === "partial"
    ? copy.accessPartial
    : copy.accessUnavailable

  return (
    <p role="note" className={`flex items-start gap-2 text-[11px] leading-5 ${requested ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground"}`}>
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}