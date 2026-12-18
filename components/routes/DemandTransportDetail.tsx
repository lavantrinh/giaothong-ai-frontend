"use client"

import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import type { DemandTransportService } from "@/lib/routes"

export function DemandTransportDetail({ service }: { service: DemandTransportService | null }) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)
  if (!service) return <p className="text-[11px] text-muted-foreground">{copy.demandUnavailable}</p>

  return (
    <div className="space-y-2 border-t border-border/70 pt-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{service.name}</Badge>
        {service.operator && <Badge variant="outline">{service.operator}</Badge>}
        {service.bookingRequired === true && <Badge variant="outline" className="border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300">{copy.bookingRequired}</Badge>}
        {service.bookingRequired === false && <span className="text-muted-foreground">{copy.bookingNotRequired}</span>}
        {service.bookingRequired === null && <span className="text-muted-foreground">{copy.bookingUnknown}</span>}
      </div>
      {service.serviceArea.length > 0 && <p><span className="font-semibold">{copy.serviceArea}:</span> {service.serviceArea.map((area) => area.name).join(", ")}</p>}
      {service.pickupPoints.length > 0 && <p><span className="font-semibold">{copy.pickupPoints}:</span> {service.pickupPoints.map((point) => point.name).join(", ")}</p>}
      {service.dropoffPoints.length > 0 && <p><span className="font-semibold">{copy.dropoffPoints}:</span> {service.dropoffPoints.map((point) => point.name).join(", ")}</p>}
      {service.operatingDays && <p><span className="font-semibold">{copy.operatingDays}:</span> {service.operatingDays.join(", ") || copy.unknown}</p>}
      {service.operatingHours.length > 0 && <p><span className="font-semibold">{copy.operatingHours}:</span> {service.operatingHours.map((hours) => [hours.day, hours.start, hours.end].filter(Boolean).join(" ")).join(", ")}</p>}
      {service.bookingMethod.length > 0 && <p className="wrap-break-word"><span className="font-semibold">{copy.bookingMethods}:</span> {service.bookingMethod.join(", ")}</p>}
      {service.restrictions.length > 0 && <p><span className="font-semibold">{copy.restrictions}:</span> {service.restrictions.join(", ")}</p>}
      <p className="text-muted-foreground">{service.source}{service.updatedAt ? ` · ${new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(new Date(service.updatedAt))}` : ""}</p>
    </div>
  )
}
