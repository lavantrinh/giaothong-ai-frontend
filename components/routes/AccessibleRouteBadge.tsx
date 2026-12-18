"use client"

import { AlertTriangle, CheckCircle2, CircleHelp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import type { AccessibilityInformation } from "@/lib/routes"

export function AccessibleRouteBadge({ accessibility }: { accessibility: AccessibilityInformation }) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)
  if (accessibility.status === "available") {
    return <Badge variant="outline" className="gap-1 border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"><CheckCircle2 className="size-3" />{copy.accessAvailable}</Badge>
  }
  if (accessibility.status === "partial") {
    return <Badge variant="outline" className="gap-1 border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"><AlertTriangle className="size-3" />{copy.accessPartial}</Badge>
  }
  return <Badge variant="outline" className="gap-1 border-border text-muted-foreground"><CircleHelp className="size-3" />{copy.accessUnavailable}</Badge>
}