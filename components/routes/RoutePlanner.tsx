"use client"

import { useEffect, useRef, useState } from "react"
import { LoaderCircle, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fetchRouteOptions } from "@/services/mobilityService"
import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import { useExperienceModes } from "@/lib/experienceModeStore"
import { type Route, type RouteSearchRequest, type RouteSearchResponse } from "@/lib/routes"
import { mobilityRoutePreferences, useMobilityPreferences } from "@/lib/mobilityPreferenceStore"
import { RouteResultsPanel } from "./RouteResultsPanel"
import { AccessibilitySettings } from "./AccessibilitySettings"
import { DemandTransportFilters } from "./DemandTransportFilters"
import { useRouter } from "next/navigation"

function todayInTokyo() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

interface RoutePlannerProps {
  initialDate?: string
  initialOrigin?: string
  initialDestination?: string
  onResult?: (result: RouteSearchResponse) => void
  onRouteSelect?: (route: Route) => void
  onSearchStart?: () => void
  initialSelectedRouteId?: string | null
  disruptionContext?: NonNullable<RouteSearchRequest["disruptionContext"]>
  demandTransportOnly?: boolean
  onSegmentSelect?: (route: Route, segmentId: string) => void
  compact?: boolean
  autoSearch?: boolean
}

export function RoutePlanner({
  initialDate,
  initialOrigin = "",
  initialDestination = "",
  onResult,
  onRouteSelect,
  onSearchStart,
  initialSelectedRouteId = null,
  disruptionContext,
  demandTransportOnly: initialDemandTransportOnly = false,
  onSegmentSelect,
  compact = false,
  autoSearch = false,
}: RoutePlannerProps) {
  const { locale } = useI18n()
  const { easyMobilityMode } = useExperienceModes()
  const {
    preferences: mobilityPreferences,
    setRoutePreference,
    setAccessibilityPreferences,
  } = useMobilityPreferences()
  const copy = useRouteCopy(locale)
  const router = useRouter()
  const [origin, setOrigin] = useState(initialOrigin)
  const [destination, setDestination] = useState(initialDestination)
  const [date, setDate] = useState(() => initialDate || todayInTokyo())
  const preference = mobilityPreferences.routePreference
  const accessibilityPreferences = mobilityPreferences.accessibilityPreferences
  const [demandTransportOnly, setDemandTransportOnly] = useState(initialDemandTransportOnly)
  const [bookingRequiredOnly, setBookingRequiredOnly] = useState(false)
  const [serviceArea, setServiceArea] = useState("")
  const [result, setResult] = useState<RouteSearchResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (autoSearch) formRef.current?.requestSubmit()
  }, [autoSearch])

  async function searchRoutes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!origin.trim() || !destination.trim() || loading) return
    onSearchStart?.()
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    try {
      const data = await fetchRouteOptions({
        origin: origin.trim(),
        destination: destination.trim(),
        date,
        preference,
        locale,
        accessibilityPreferences,
        demandTransportOnly,
        bookingRequiredOnly,
        serviceArea,
        ...(disruptionContext ? { disruptionContext } : {}),
      }, controller.signal)
      setResult(data)
      onResult?.(data)
    } catch {
      setResult(null)
      setError(copy.error)
    } finally {
      setLoading(false)
    }
  }

  function openRouteOnMap(route: Route, segmentId: string) {
    const query = new URLSearchParams({
      origin: route.departure.name,
      destination: route.arrival.name,
      routeId: route.id,
      segmentId,
    })
    if (route.segments[0]?.serviceDate) query.set("date", route.segments[0].serviceDate)
    if (route.segments.some((segment) => segment.mode === "demand_transport")) query.set("demand", "1")
    router.push(`/map?${query.toString()}`)
  }

  return (
    <section className={`min-w-0 space-y-4 ${compact ? "" : "max-w-4xl"}`}>
      {!compact && (
        <header>
          <h2 className="text-lg font-bold">{copy.title}</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{copy.description}</p>
        </header>
      )}
      <form ref={formRef} onSubmit={searchRoutes} className="grid gap-3 border-y border-border py-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-semibold">
          {copy.origin}
          <input required value={origin} onChange={(event) => setOrigin(event.target.value)} className={`${easyMobilityMode ? "h-14 text-base" : "h-10 text-sm"} min-w-0 rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring`} />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold">
          {copy.destination}
          <input required value={destination} onChange={(event) => setDestination(event.target.value)} className={`${easyMobilityMode ? "h-14 text-base" : "h-10 text-sm"} min-w-0 rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring`} />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold">
          {copy.date}
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={`${easyMobilityMode ? "h-14 text-base" : "h-10 text-sm"} rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring`} />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold">
          {copy.preference}
          <select value={preference} onChange={(event) => setRoutePreference(event.target.value as typeof preference)} className={`${easyMobilityMode ? "h-14 text-base" : "h-10 text-sm"} rounded-md border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring`}>
            {mobilityRoutePreferences.map((item) => <option key={item} value={item}>{copy.preferences[item]}</option>)}
          </select>
        </label>
        <AccessibilitySettings value={accessibilityPreferences} onChange={setAccessibilityPreferences} />
        <DemandTransportFilters
          demandTransportOnly={demandTransportOnly}
          bookingRequiredOnly={bookingRequiredOnly}
          serviceArea={serviceArea}
          onDemandTransportOnlyChange={setDemandTransportOnly}
          onBookingRequiredOnlyChange={setBookingRequiredOnly}
          onServiceAreaChange={setServiceArea}
        />
        <Button type="submit" disabled={!origin.trim() || !destination.trim() || loading} className={`${easyMobilityMode ? "h-14 text-base" : "h-10"} gap-2 rounded-md sm:col-span-2 sm:justify-self-end`}>
          {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}
          {loading ? copy.searching : copy.search}
        </Button>
      </form>
      <RouteResultsPanel
        response={result}
        loading={loading}
        error={error}
        initialSelectedRouteId={initialSelectedRouteId}
        onSegmentSelect={onSegmentSelect || openRouteOnMap}
        easyMobilityMode={easyMobilityMode}
        onRouteSelect={onRouteSelect}
      />
    </section>
  )
}