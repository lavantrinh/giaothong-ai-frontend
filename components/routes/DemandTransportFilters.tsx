"use client"

import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"

interface DemandTransportFiltersProps {
  demandTransportOnly: boolean
  bookingRequiredOnly: boolean
  serviceArea: string
  onDemandTransportOnlyChange: (value: boolean) => void
  onBookingRequiredOnlyChange: (value: boolean) => void
  onServiceAreaChange: (value: string) => void
}

export function DemandTransportFilters({
  demandTransportOnly,
  bookingRequiredOnly,
  serviceArea,
  onDemandTransportOnlyChange,
  onBookingRequiredOnlyChange,
  onServiceAreaChange,
}: DemandTransportFiltersProps) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)

  return (
    <fieldset className="grid gap-2 border-t border-border pt-3 sm:col-span-2">
      <legend className="px-1 text-xs font-semibold">{copy.demandTab}</legend>
      <div className="grid gap-2 md:grid-cols-2">
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={demandTransportOnly} onChange={(event) => onDemandTransportOnlyChange(event.target.checked)} className="size-4 accent-blue-700" />
          {copy.demandTransportOnly}
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={bookingRequiredOnly} onChange={(event) => onBookingRequiredOnlyChange(event.target.checked)} className="size-4 accent-blue-700" />
          {copy.bookingRequiredOnly}
        </label>
        <label className="grid gap-1 text-xs font-medium md:col-span-2">
          {copy.serviceAreaFilter}
          <input value={serviceArea} onChange={(event) => onServiceAreaChange(event.target.value)} placeholder={copy.serviceAreaPlaceholder} className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring" />
        </label>
      </div>
    </fieldset>
  )
}