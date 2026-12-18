"use client"

import { useState } from "react"
import { Bike, BusFront, Clock3, Footprints, Plane, Route as RouteIcon, Ship, TrainFront } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import { useExperienceCopy } from "@/lib/experienceI18n"
import { emptyAccessibilityInformation, type Route, type RouteMode, type RouteSearchResponse } from "@/lib/routes"
import { getRouteViewModel } from "@/lib/routePresentation.mjs"
import { formatEvidenceDateTime, getAssistantCopy } from "@/lib/assistantEvidence.mjs"
import { fareLines, fareLookupNotice } from "@/lib/farePresentation.mjs"
import { showSimulationActions } from "@/lib/features"
import { AccessibleRouteBadge } from "./AccessibleRouteBadge"
import { AccessibilityRouteDetail } from "./AccessibilityRouteDetail"
import { AccessibilityWarning } from "./AccessibilityWarning"
import { DemandTransportDetail } from "./DemandTransportDetail"
import { SimulationPlanner } from "./SimulationPlanner"
import { getReliabilityCopy } from "@/lib/reliabilityI18n"

const modeIcons: Record<RouteMode, typeof TrainFront> = {
  railway: TrainFront,
  subway: TrainFront,
  bus: BusFront,
  demand_transport: RouteIcon,
  ferry: Ship,
  bike_share: Bike,
  walking: Footprints,
  flight: Plane,
}

function formatTimestamp(value: string, locale: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(date)
}

interface RouteResultsPanelProps {
  response?: RouteSearchResponse | null
  loading?: boolean
  error?: string | null
  initialSelectedRouteId?: string | null
  compact?: boolean
  onSegmentSelect?: (route: Route, segmentId: string) => void
  onRouteSelect?: (route: Route) => void
  easyMobilityMode?: boolean
}

export function RouteResultsPanel({
  response,
  loading = false,
  error = null,
  initialSelectedRouteId = null,
  compact = false,
  onSegmentSelect,
  onRouteSelect,
  easyMobilityMode = false,
}: RouteResultsPanelProps) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)
  const experienceCopy = useExperienceCopy(locale)
  const integrityCopy = getReliabilityCopy(locale)
  const evidenceCopy = getAssistantCopy(locale)
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null)
  const [showAllDepartures, setShowAllDepartures] = useState(false)
  const routes = response?.routes || []
  const selectedRoute = routes.find((route) => route.id === (selectedRouteId || initialSelectedRouteId || response?.recommendedRouteId)) || routes[0]
  const selectedView = selectedRoute ? getRouteViewModel(selectedRoute, copy, locale) : null
  const visibleCompactRoutes = compact && !showAllDepartures ? routes.slice(0, 3) : routes
  const accessibilityPreferences = response?.accessibilityPreferences || {
    wheelchair: false,
    stroller: false,
    elderlyTraveler: false,
    minimizeWalking: false,
    avoidStairs: false,
    preferElevators: false,
    preferEscalators: false,
    luggage: false,
  }

  return (
    <div className="space-y-3" aria-live="polite">
      {loading && (
        <div className="flex items-center gap-2 border-y border-border py-4 text-sm text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-blue-600" />
          {copy.searching}
        </div>
      )}
      {error && <p role="alert" className="border-y border-destructive/30 py-3 text-sm text-destructive">{error}</p>}
      {!loading && !error && response?.status === "needs_information" && (
        <p className="border-y border-amber-500/30 py-3 text-sm text-amber-800 dark:text-amber-300">
          {response.missingFields?.includes("origin") ? copy.missingOrigin : copy.missingDestination}
        </p>
      )}
      {!loading && !error && response?.status === "partial" && (response.sourceErrors?.length ?? 0) > 0 && (
        <p className="border-y border-amber-500/30 py-3 text-xs text-amber-800 dark:text-amber-300">{copy.partial}</p>
      )}
      {!loading && !error && response?.demandTransportOnly && response.demandTransportStatus === "unavailable" && (
        <p className="border-y border-border py-3 text-xs text-muted-foreground">{copy.demandUnavailable}</p>
      )}
      {!loading && !error && response?.accessibilityWarning && (
        <AccessibilityWarning accessibility={selectedRoute?.accessibility || emptyAccessibilityInformation()} preferences={accessibilityPreferences} />
      )}
      {!loading && !error && response?.disruptionImpact && response.disruptionImpact.severity !== "none" && (
        <section className="space-y-3 border-l-2 border-amber-500 bg-amber-500/5 px-3 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">
              {response.disruptionImpact.whatIf ? copy.whatIfScenario : copy.affectedArea}
            </h3>
            <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
              {copy.severities[response.disruptionImpact.severity]}
            </Badge>
          </div>
          {response.disruptionImpact.stale && (
            <p className="text-xs text-amber-800 dark:text-amber-300">{copy.staleRealtime}</p>
          )}
          {response.disruptionImpact.affectedSegments.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">{copy.affectedSegments}</p>
              <ul className="mt-1 space-y-1 text-xs">
                {response.disruptionImpact.affectedSegments.map((segment) => (
                  <li key={segment.id}>
                    {segment.routeName || copy.modes[segment.mode]}: {segment.from.name} → {segment.to.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {response.disruptionImpact.affectedStations.length > 0 && (
            <p className="text-xs"><span className="font-semibold">{copy.affectedArea}:</span> {response.disruptionImpact.affectedStations.map((station) => station.name).join(", ")}</p>
          )}
          {response.disruptionImpact.affectedOperators.length > 0 && (
            <p className="text-xs"><span className="font-semibold">{copy.affectedOperators}:</span> {response.disruptionImpact.affectedOperators.join(", ")}</p>
          )}
          {response.disruptionImpact.reason && (
            <p className="text-xs"><span className="font-semibold">{copy.disruptionReason}:</span> {response.disruptionImpact.reason}</p>
          )}
          {response.disruptionImpact.lastUpdated && (
            <p className="text-[11px] text-muted-foreground"><span className="font-semibold">{copy.lastUpdated}:</span> {formatTimestamp(response.disruptionImpact.lastUpdated, locale)}</p>
          )}
          {!response.disruptionImpact.stale && response.disruptionExplanation && <p className="text-sm leading-6">{response.disruptionExplanation}</p>}
          {!response.disruptionImpact.stale && (
            <div className="border-t border-amber-500/20 pt-2">
                <h4 className="text-xs font-bold">{copy.alternativesTitle}</h4>
                <p className="mt-1 text-[11px] text-muted-foreground">{copy.avoidsAffected}</p>
                {response.disruptionImpact.alternativeRoutes.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">{copy.noAlternatives}</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {response.disruptionImpact.alternativeRoutes.map((route) => {
                      const view = getRouteViewModel(route, copy, locale)
                      return (
                        <li key={route.id} className="border-t border-border/70 pt-2">
                          <p className="text-xs font-semibold">{view.title}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {view.segments.map((segment) => `${segment.mode}: ${segment.status}${segment.updatedAt ? ` · ${copy.lastUpdated} ${segment.updatedAt}` : ""}`).join(" · ")}
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {view.facts.find((fact) => fact.key === "duration")?.label}: {view.facts.find((fact) => fact.key === "duration")?.value}
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                )}
            </div>
          )}
        </section>
      )}
      {!loading && !error && response && routes.length === 0 && response.status !== "needs_information"
        && !(response.demandTransportOnly && response.demandTransportStatus === "unavailable") && (
        <p className="border-y border-border py-4 text-sm text-muted-foreground">
          {response.demandTransportOnly && response.demandTransportStatus === "available" ? copy.demandNoMatch : copy.noRoutes}
        </p>
      )}
      {!loading && !error && response && routes.length > 0 && (
        <>
          {compact ? (
          <>
            <section className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 px-4 py-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold">{selectedView?.title}</h3>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {selectedView?.segments.map((segment) => segment.routeName || segment.mode).join(" → ")}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="font-semibold tabular-nums">
                    {selectedView?.facts.find((fact) => fact.key === "duration")?.value}
                    {selectedRoute?.durationEstimated ? ` · ${copy.durationEstimated}` : ""}
                  </span>
                  <span className="text-muted-foreground">{copy.transfers}: {selectedRoute?.transfers}</span>
                </div>
                {(selectedRoute?.fare || response.fareRequest || selectedRoute?.fareLookupStatus) && (
                  <p className="w-full text-xs text-muted-foreground">
                    {fareLookupNotice(selectedRoute?.fareLookupStatus, locale) || fareLines(selectedRoute?.fare, locale, response.fareRequest).join(" · ")}
                  </p>
                )}
              </div>
              <div className="px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-muted-foreground">{copy.departureOptions} ({routes.length})</h4>
                  {routes.length > 3 && (
                    <button
                      type="button"
                      className="min-h-9 rounded-md px-2 text-xs font-medium text-primary hover:bg-muted"
                      aria-expanded={showAllDepartures}
                      onClick={() => setShowAllDepartures((value) => !value)}
                    >
                      {showAllDepartures ? copy.showFewerOptions : copy.showAllOptions(routes.length)}
                    </button>
                  )}
                </div>
                <div className={`grid gap-1.5 ${showAllDepartures ? "max-h-56 overflow-y-auto pr-1" : ""}`}>
                  {visibleCompactRoutes.map((route) => {
                    const selected = selectedRoute?.id === route.id
                    const view = getRouteViewModel(route, copy, locale)
                    const departure = view.segments[0]?.departureTime || copy.unknown
                    const arrival = view.segments.at(-1)?.arrivalTime
                    return (
                      <button
                        key={route.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => { setSelectedRouteId(route.id); onRouteSelect?.(route) }}
                        className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${selected ? "border-blue-600 bg-blue-500/5" : "border-transparent bg-muted/40 hover:border-border hover:bg-muted"}`}
                      >
                        <span className="min-w-14 text-lg font-bold tabular-nums">{departure}</span>
                        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                          {view.segments.map((segment) => segment.routeName || segment.mode).join(" → ")}
                          {arrival ? ` · ${copy.arrival} ${arrival}` : ""}
                        </span>
                        <span className="shrink-0 text-xs font-medium tabular-nums">
                          {route.duration === null ? copy.unknown : `${route.duration} ${copy.minuteShort}`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="border-t border-border/70 px-4 py-2 text-[11px] text-muted-foreground">
                {selectedRoute?.integrity === "verified" ? integrityCopy.verified : integrityCopy.incomplete}
                {selectedRoute?.durationEstimated ? ` · ${copy.durationEstimated}` : ""}
                {selectedRoute?.segments.some((segment) => segment.timeBasis !== "realtime") ? ` · ${evidenceCopy.static}` : ""}
              </div>
            </section>
            {showSimulationActions && selectedRoute && response && <SimulationPlanner baseRoute={selectedRoute} response={response} />}
          </>
          ) : (
          <>
          <div className="grid gap-2">
            {routes.map((route, index) => {
              const selected = selectedRoute?.id === route.id
              const view = getRouteViewModel(route, copy, locale)
              return (
                <button
                  key={route.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => { setSelectedRouteId(route.id); onRouteSelect?.(route) }}
                  className={`w-full border px-3 text-left transition-colors ${easyMobilityMode ? "min-h-16 py-4" : "py-3"} ${selected ? "border-blue-600 bg-blue-500/5" : "border-border bg-background hover:bg-muted/40"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold">{copy.selectRoute} {index + 1}</span>
                    {route.segments.map((segment) => {
                      const Icon = modeIcons[segment.mode]
                      return <Icon key={segment.id} className="size-4 shrink-0 text-blue-700 dark:text-blue-300" aria-label={copy.modes[segment.mode]} />
                    })}
                  </div>
                  {easyMobilityMode ? (
                    <p className="mt-2 text-sm">{view.title}</p>
                  ) : (
                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                      {view.facts.filter((fact) => fact.key !== "cost" || (!route.fare && !response.fareRequest)).map((fact) => (
                      <div key={fact.key} className="contents">
                        <span className="text-muted-foreground">{fact.label}</span>
                        <span className="text-right font-medium tabular-nums">{fact.value}</span>
                      </div>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-xs">
                    {view.segments.map((segment) => segment.routeName || segment.mode).join(" → ")}
                    {route.segments[0]?.departureTime && ` · ${copy.departure}: ${view.segments[0].departureTime}`}
                    {route.segments[0]?.serviceDate && ` · ${evidenceCopy.serviceDate}: ${formatEvidenceDateTime(route.segments[0].serviceDate, locale)}`}
                  </p>
                  {(route.fare || response.fareRequest || fareLookupNotice(route.fareLookupStatus, locale)) && (
                    <p className="mt-1 text-xs">{fareLookupNotice(route.fareLookupStatus, locale) || fareLines(route.fare, locale, response.fareRequest).join(" · ")}</p>
                  )}
                  {!easyMobilityMode && <p className="mt-2 text-[11px] text-muted-foreground">{copy.reliability}: {view.reliability}</p>}
                  <p className="mt-2 text-xs font-medium text-muted-foreground">{route.integrity === "verified" ? integrityCopy.verified : integrityCopy.incomplete}</p>
                  {route.durationEstimated && <p className="mt-1 text-xs text-muted-foreground">{copy.durationEstimated}</p>}
                  {!route.estimatedCost && !route.fare && !response.fareRequest && !fareLookupNotice(route.fareLookupStatus, locale) && <p className="mt-1 text-xs text-muted-foreground">{copy.fareUnavailable}</p>}
                  {!easyMobilityMode && <div className="mt-2"><AccessibleRouteBadge accessibility={route.accessibility} /></div>}
                  {route.segments.some((segment) => segment.mode === "demand_transport" && segment.demandTransport?.bookingRequired === true) && (
                    <Badge variant="outline" className="mt-2 border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300">{copy.bookingRequired}</Badge>
                  )}
                </button>
              )
            })}
          </div>

          {selectedRoute && easyMobilityMode && selectedRoute.integrity === "verified" && (
            <section className="border-t border-border pt-4" aria-label={experienceCopy.steps}>
              <h3 className="mb-3 text-base font-bold">{experienceCopy.steps}</h3>
              <ol className="space-y-3">
                {selectedRoute.segments.map((segment, index) => {
                  const segmentView = selectedView?.segments[index]
                  const from = segmentView?.from || segment.from.name
                  const to = segmentView?.to || segment.to.name
                  const instruction = segment.mode === "walking"
                    ? experienceCopy.walkStep(from, to)
                    : experienceCopy.rideStep(from, segmentView?.mode || copy.modes[segment.mode], segmentView?.routeName || "", to)
                  return (
                    <li key={segment.id} className="flex gap-3 border-l-2 border-blue-600/50 py-2 pl-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-600/10 text-sm font-bold text-blue-800 dark:text-blue-200">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-medium leading-7">{instruction}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{experienceCopy.timesStep(segmentView?.departureTime || copy.unknown, segmentView?.arrivalTime || copy.unknown)}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          )}
          {selectedRoute && (!easyMobilityMode || selectedRoute.integrity !== "verified") && (
            <section className="border-t border-border pt-3" aria-label={copy.segments}>
              <h3 className="mb-2 text-sm font-semibold">{copy.segments}</h3>
              <AccessibilityRouteDetail accessibility={selectedRoute.accessibility} preferences={accessibilityPreferences} />
              <ol className="space-y-2">
                {selectedRoute.segments.map((segment, index) => {
                  const Icon = modeIcons[segment.mode]
                  const segmentView = selectedView?.segments[index]
                  return (
                    <li key={segment.id}>
                      <button
                        type="button"
                        disabled={!onSegmentSelect || ![segment.from, segment.to].some((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude))}
                        onClick={() => onSegmentSelect?.(selectedRoute, segment.id)}
                        className="flex w-full items-start gap-3 border-l-2 border-blue-600/50 py-2 pl-3 text-left enabled:hover:bg-muted/30 disabled:cursor-default"
                      >
                        <Icon className="mt-0.5 size-4 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                            <span>{segmentView?.mode}</span>
                            {segmentView?.routeName && <span className="text-muted-foreground">{segmentView.routeName}</span>}
                            {segmentView?.operator && <Badge variant="outline" className="h-5 px-1.5 text-[10px]">{segmentView.operator}</Badge>}
                          </span>
                          <span className="mt-1 block text-xs">{segmentView?.from} → {segmentView?.to}</span>
                          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            <span>{copy.departure}: {segmentView?.departureTime}</span>
                            <span>{copy.arrival}: {segmentView?.arrivalTime}</span>
                            <span>{segmentView?.duration}</span>
                          </span>
                          <span className="mt-1 block text-[11px] text-muted-foreground">
                            {copy.reliability}: {segmentView?.status} · {segmentView?.source}
                          </span>
                          {segmentView?.delay !== null && segmentView && segmentView.delay > 0 && (
                            <span className="mt-1 block text-[11px] font-medium text-amber-700 dark:text-amber-300">
                              {copy.delay}: {segmentView.delay} {copy.minuteShort}
                            </span>
                          )}
                          {segment.mode === "bike_share" && (
                            <span className="mt-1 block text-[11px] text-muted-foreground">
                              {copy.bikes}: {segmentView?.availableBikes ?? copy.unknown} · {copy.docks}: {segmentView?.availableDocks ?? copy.unknown}
                            </span>
                          )}
                          {segment.mode === "demand_transport" && <DemandTransportDetail service={segment.demandTransport} />}
                        </span>
                        <Clock3 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="sr-only">{index + 1}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </section>
          )}
          {showSimulationActions && selectedRoute && response && <SimulationPlanner baseRoute={selectedRoute} response={response} />}
          {response.unavailableModes && response.unavailableModes.length > 0 && (
            <p className="text-[11px] leading-5 text-muted-foreground">
              {copy.unsupported} {response.unavailableModes.map((mode) => copy.modes[mode as RouteMode] || mode).join(", ")}.
            </p>
          )}
          </>
          )}
        </>
      )}
    </div>
  )
}