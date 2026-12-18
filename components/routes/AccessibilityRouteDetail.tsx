"use client"

import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import type { AccessibilityInformation, AccessibilityPreferences } from "@/lib/routes"
import { AccessibleRouteBadge } from "./AccessibleRouteBadge"
import { AccessibilityWarning } from "./AccessibilityWarning"

function yesNo(value: boolean | null, yes: string, no: string, unknown: string) {
  return value === null ? unknown : value ? yes : no
}

export function AccessibilityRouteDetail({
  accessibility,
  preferences,
}: {
  accessibility: AccessibilityInformation
  preferences: AccessibilityPreferences
}) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)
  const hasFacts = accessibility.wheelchairAccessible !== null
    || accessibility.strollerAccessible !== null
    || accessibility.stairs !== null
    || accessibility.elevators !== null
    || accessibility.escalators !== null
    || accessibility.accessibleEntrance !== null
    || accessibility.platformAccessible !== null
    || accessibility.pathways !== null

  return (
    <div className="space-y-2 border-t border-border/70 pt-2">
      <AccessibleRouteBadge accessibility={accessibility} />
      {hasFacts && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
          <dt className="text-muted-foreground">{copy.wheelchairAccess}</dt><dd>{yesNo(accessibility.wheelchairAccessible, copy.yes, copy.no, copy.unknown)}</dd>
          <dt className="text-muted-foreground">{copy.strollerAccess}</dt><dd>{yesNo(accessibility.strollerAccessible, copy.yes, copy.no, copy.unknown)}</dd>
          {accessibility.stairs !== null && <><dt className="text-muted-foreground">{copy.stairs}</dt><dd>{accessibility.stairs}</dd></>}
          {accessibility.elevators !== null && <><dt className="text-muted-foreground">{copy.elevators}</dt><dd>{accessibility.elevators}</dd></>}
          {accessibility.escalators !== null && <><dt className="text-muted-foreground">{copy.escalators}</dt><dd>{accessibility.escalators}</dd></>}
          <dt className="text-muted-foreground">{copy.accessibleEntrance}</dt><dd>{yesNo(accessibility.accessibleEntrance, copy.yes, copy.no, copy.unknown)}</dd>
          <dt className="text-muted-foreground">{copy.platformAccess}</dt><dd>{yesNo(accessibility.platformAccessible, copy.yes, copy.no, copy.unknown)}</dd>
          <dt className="text-muted-foreground">{copy.pathwayAccess}</dt><dd>{yesNo(accessibility.pathways, copy.yes, copy.no, copy.unknown)}</dd>
        </dl>
      )}
      {accessibility.source && <p className="text-[11px] text-muted-foreground">{copy.source}: {accessibility.source}</p>}
      {accessibility.updatedAt && (
        <p className="text-[11px] text-muted-foreground">
          {copy.lastUpdated}: {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(new Date(accessibility.updatedAt))}
        </p>
      )}
      <AccessibilityWarning accessibility={accessibility} preferences={preferences} />
      {accessibility.details.map((detail, index) => <p key={`${index}-${detail}`} className="text-[11px] text-muted-foreground">{detail}</p>)}
    </div>
  )
}