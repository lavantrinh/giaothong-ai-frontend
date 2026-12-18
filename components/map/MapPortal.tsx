"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import {
  AlertCircle,
  Bike,
  BusFront,
  LoaderCircle,
  MapPin,
  CircleDot,
  RefreshCw,
  Route as RouteIcon,
  Search,
  TrainFront,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { useMapCopy } from "@/lib/mapI18n"
import { statusLabels, sourceFreshness } from "@/lib/transportStatus.mjs"
import { getAssistantCopy } from "@/lib/assistantEvidence.mjs"
import { useRouteCopy } from "@/lib/routeI18n"
import type { MobilityCoverageArea, MobilityCoverageOption, MobilityCoverageResponse, Route, RouteSearchResponse } from "@/lib/routes"
import { RoutePlanner } from "@/components/routes/RoutePlanner"
import { MobilityCoveragePanel, type CoverageCenter } from "@/components/map/MobilityCoveragePanel"
import { useCoverageCopy } from "@/lib/coverageI18n"
import { normalizeTrainInformation, type TrainStatus } from "@/lib/transit"
import { fetchTrainInformation } from "@/services/trainInformationService"
import {
  fetchBikeShareProviders,
  fetchBikeShareStations,
  fetchMobilityCoverageExplanation,
  fetchBusRoutes,
  fetchBusStops,
  fetchLiveBuses,
  fetchLiveTrains,
  fetchMappableRailways,
  fetchMappableStations,
  type BikeShareProvider,
  type BikeShareStation,
  type BusRouteOption,
  type BusStopOption,
  type LiveBus,
  type LiveTrain,
  type MappableRailway,
  type StationOption,
} from "@/services/mobilityService"
import type { CoverageCircle, MapMarker, MapTone } from "./TransitMap"

const TransitMap = dynamic(() => import("./TransitMap"), {
  ssr: false,
  loading: () => (
    <div className="grid size-full place-items-center bg-muted/30">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
    </div>
  ),
})

type LayerId = "rail" | "bus" | "bike" | "route" | "demand" | "coverage"

type Located = { latitude: number | null; longitude: number | null }

function subscribeToLocation(listener: () => void) {
  window.addEventListener("popstate", listener)
  return () => window.removeEventListener("popstate", listener)
}

function getLocationSearch() {
  return window.location.search
}

function getServerLocationSearch() {
  return ""
}

function hasCoordinates<T extends Located>(item: T): item is T & { latitude: number; longitude: number } {
  return typeof item.latitude === "number" && typeof item.longitude === "number"
}

function normalizeSearch(value: string) {
  return value.normalize("NFKC").toLowerCase()
}

function railwayTone(railwayId: string, statuses: TrainStatus[]): MapTone {
  const match = statuses.find((item) => item.railwayId === railwayId)
  if (!match || sourceFreshness(match.sourceTimestamp) !== "fresh") return "unknown"
  if (match?.status === "suspended" || match?.status === "cancelled") return "suspended"
  if (match?.status === "delayed") return "delayed"
  return match?.status === "normal" ? "normal" : "unknown"
}

function delayTone(delaySeconds: number | null): MapTone {
  if (delaySeconds === null) return "unknown"
  if (delaySeconds > 0) return "delayed"
  return "vehicle"
}

function formatTokyoTime(value: string) {
  if (!value) return "--"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "--"
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  }).format(date)
}

export function MapPortal({ darkMode }: { darkMode: boolean }) {
  const { locale, t } = useI18n()
  const copy = useMapCopy(locale)
  const routeCopy = useRouteCopy(locale)
  const coverageCopy = useCoverageCopy(locale)
  const locationSearch = useSyncExternalStore(subscribeToLocation, getLocationSearch, getServerLocationSearch)
  const routeParams = new URLSearchParams(locationSearch)
  const initialOrigin = routeParams.get("origin") || ""
  const initialDestination = routeParams.get("destination") || ""
  const disruptionLineId = routeParams.get("disruptionLineId") || ""
  const disruptionContext = disruptionLineId
    ? { lineId: disruptionLineId, whatIf: routeParams.get("whatIf") === "1" }
    : undefined
  const demandLayerRequested = routeParams.get("demand") === "1"
  const hasRouteQuery = Boolean(initialOrigin.trim() && initialDestination.trim())
  const hasRouteContext = hasRouteQuery || Boolean(disruptionLineId) || demandLayerRequested
  const [layer, setLayer] = useState<LayerId>("rail")
  const activeLayer: LayerId = hasRouteContext ? demandLayerRequested ? "demand" : "route" : layer
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const [railways, setRailways] = useState<MappableRailway[]>([])
  const [railwayId, setRailwayId] = useState("")
  const [railwayQuery, setRailwayQuery] = useState("")
  const [stations, setStations] = useState<StationOption[]>([])
  const [trainStatuses, setTrainStatuses] = useState<TrainStatus[]>([])
  const [trains, setTrains] = useState<LiveTrain[]>([])
  const [showTrains, setShowTrains] = useState(true)

  const [routes, setRoutes] = useState<BusRouteOption[]>([])
  const [routeId, setRouteId] = useState("")
  const [routeQuery, setRouteQuery] = useState("")
  const [stops, setStops] = useState<BusStopOption[]>([])
  const [buses, setBuses] = useState<LiveBus[]>([])

  const [providers, setProviders] = useState<BikeShareProvider[]>([])
  const [providerId, setProviderId] = useState("docomo-tokyo")
  const [bikeQuery, setBikeQuery] = useState("")
  const [bikeStations, setBikeStations] = useState<BikeShareStation[]>([])
  const [routeResult, setRouteResult] = useState<RouteSearchResponse | null>(null)
  const [focusedRoute, setFocusedRoute] = useState<Route | null>(null)
  const [focusPoint, setFocusPoint] = useState<[number, number] | null>(null)
  const [focusKey, setFocusKey] = useState("")
  const [coverageCenter, setCoverageCenter] = useState<CoverageCenter | null>(null)
  const [coverageResult, setCoverageResult] = useState<MobilityCoverageResponse | null>(null)
  const [selectedCoverageArea, setSelectedCoverageArea] = useState<MobilityCoverageArea | null>(null)
  const [coverageExplanation, setCoverageExplanation] = useState<string | null>(null)
  const [coverageExplanationLoading, setCoverageExplanationLoading] = useState(false)
  const coverageExplanationRequest = useRef(0)

  async function selectCoverageArea(area: MobilityCoverageArea, radiusMeters = coverageResult?.radiusMeters || 1000) {
    setSelectedCoverageArea(area)
    setCoverageExplanation(null)
    if (!coverageCenter) return
    const requestId = ++coverageExplanationRequest.current
    setCoverageExplanationLoading(true)
    try {
      const result = await fetchMobilityCoverageExplanation(
        coverageCenter.latitude,
        coverageCenter.longitude,
        radiusMeters,
        area.id,
        locale
      )
      if (requestId === coverageExplanationRequest.current) setCoverageExplanation(result.explanation)
    } catch {
      if (requestId === coverageExplanationRequest.current) setCoverageExplanation(coverageCopy.explanationUnavailable)
    } finally {
      if (requestId === coverageExplanationRequest.current) setCoverageExplanationLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadCatalog() {
      setError(null)
      try {
        if (activeLayer === "rail" && railways.length === 0) {
          const [railwayData, trainData] = await Promise.all([
            fetchMappableRailways(controller.signal),
            fetchTrainInformation(controller.signal),
          ])
          setRailways(railwayData)
          setTrainStatuses(normalizeTrainInformation(trainData, locale, t))
        }
        if (activeLayer === "bus" && routes.length === 0) {
          setRoutes(await fetchBusRoutes(controller.signal))
        }
        if (activeLayer === "bike" && providers.length === 0) {
          setProviders(await fetchBikeShareProviders(controller.signal))
        }
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return
        setError(copy.error)
      }
    }

    void loadCatalog()
    return () => controller.abort()
  }, [activeLayer, locale, t, copy.error, railways.length, routes.length, providers.length])

  useEffect(() => {
    if (activeLayer !== "rail" || !railwayId || !showTrains) return
    const controller = new AbortController()

    function loadTrains() {
      fetchLiveTrains(railwayId, controller.signal)
        .then(setTrains)
        .catch(() => undefined)
    }

    loadTrains()
    const timer = setInterval(loadTrains, 30_000)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [activeLayer, railwayId, showTrains])

  useEffect(() => {
    if (activeLayer !== "bus" || !routeId) return
    const controller = new AbortController()

    function loadVehicles() {
      fetchLiveBuses(routeId, controller.signal)
        .then(setBuses)
        .catch(() => undefined)
    }

    loadVehicles()
    const timer = setInterval(loadVehicles, 30_000)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [activeLayer, routeId])

  async function selectRailway(nextRailway: string) {
    setRailwayId(nextRailway)
    setStations([])
    setTrains([])
    if (!nextRailway) return

    setLoading(true)
    setError(null)
    try {
      setStations(await fetchMappableStations(nextRailway))
    } catch {
      setError(copy.error)
    } finally {
      setLoading(false)
    }
  }

  async function selectRoute(nextRoute: string) {
    setRouteId(nextRoute)
    setStops([])
    setBuses([])
    if (!nextRoute) return

    setLoading(true)
    setError(null)
    try {
      setStops(await fetchBusStops(nextRoute))
    } catch {
      setError(copy.error)
    } finally {
      setLoading(false)
    }
  }

  async function loadBikeStations() {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchBikeShareStations({
        provider: providerId,
        query: bikeQuery.trim(),
        limit: 100,
      })
      setBikeStations(result.stations)
    } catch {
      setError(copy.error)
    } finally {
      setLoading(false)
    }
  }

  const normalizedRailwayQuery = normalizeSearch(railwayQuery.trim())
  const filteredRailways = railways.filter((railway) => {
    if (railway.id === railwayId || !normalizedRailwayQuery) return true
    return normalizeSearch([railway.title, railway.titleEn, railway.operator].join(" ")).includes(normalizedRailwayQuery)
  })

  const normalizedRouteQuery = normalizeSearch(routeQuery.trim())
  const filteredRoutes = routes.filter((route) => {
    if (route.id === routeId || !normalizedRouteQuery) return true
    return normalizeSearch([route.title, route.operator, route.origin, route.destination].join(" ")).includes(normalizedRouteQuery)
  })

  const orderedStops = [...stops].sort((first, second) => first.index - second.index).filter(hasCoordinates)

  let markers: MapMarker[] = []
  let path: [number, number][] = []

  if (activeLayer === "rail") {
    markers = stations.filter(hasCoordinates).map((station) => ({
      id: station.id,
      latitude: station.latitude,
      longitude: station.longitude,
      title: station.title,
      subtitle: station.titleEn || undefined,
      tone: railwayTone(station.railway || railwayId, trainStatuses),
      details: station.code ? [{ label: copy.station, value: station.code }] : undefined,
    }))

    if (showTrains) {
      markers = [
        ...markers,
        ...trains.map((train) => {
          const lateMinutes = train.delaySeconds === null ? null : Math.round(train.delaySeconds / 60)
          return {
            id: train.id,
            latitude: train.latitude,
            longitude: train.longitude,
            title: `${train.trainNumber || copy.liveTrain}${train.trainType ? ` · ${train.trainType}` : ""}`,
            subtitle: `${statusLabels[locale].estimated} · ${train.betweenStations ? `${copy.betweenStations}: ${train.fromStation} → ${train.toStation}` : `${copy.atStation}: ${train.fromStation}`}`,
            tone: train.freshness === "fresh" ? delayTone(train.delaySeconds) : "unknown",
            pulse: true,
            details: [
              { label: copy.destination, value: train.destination || "--" },
              {
                label: copy.statusLabel,
                value:
                  train.freshness !== "fresh" || train.delaySeconds === null
                    ? statusLabels[locale][train.freshness === "unknown" ? "unknown" : "stale"]
                    : `${copy.delayLabel} ${lateMinutes} ${copy.minutesShort}`,
              },
              { label: copy.updated, value: formatTokyoTime(train.updatedAt) },
            ],
          }
        }),
      ]
    }
  }

  if (activeLayer === "bus") {
    path = orderedStops.map((stop) => [stop.latitude, stop.longitude] as [number, number])
    markers = [
      ...orderedStops.map((stop) => ({
        id: stop.id,
        latitude: stop.latitude,
        longitude: stop.longitude,
        title: `${stop.index}. ${stop.title}`,
        subtitle: copy.busStop,
        tone: "stop" as MapTone,
      })),
      ...buses.filter(hasCoordinates).map((bus) => ({
        id: bus.id,
        latitude: bus.latitude,
        longitude: bus.longitude,
        title: bus.busNumber || bus.id.split(":").at(-1) || copy.liveBus,
        subtitle: copy.liveBus,
        tone: "vehicle" as MapTone,
        pulse: true,
        details: [
          { label: copy.operator, value: bus.operator || "--" },
          { label: copy.updated, value: formatTokyoTime(bus.updatedAt) },
        ],
      })),
    ]
  }

  if (activeLayer === "bike") {
    markers = bikeStations.filter(hasCoordinates).map((station) => ({
      id: station.id,
      latitude: station.latitude,
      longitude: station.longitude,
      title: station.name,
      subtitle: station.address || copy.bikeStation,
      tone: "bike" as MapTone,
      details: [
        { label: copy.bikesAvailable, value: String(station.bikesAvailable) },
        { label: copy.docksAvailable, value: String(station.docksAvailable) },
      ],
    }))
  }

  if ((activeLayer === "route" || activeLayer === "demand") && focusedRoute) {
    for (const segment of focusedRoute.segments) {
      const locations = [segment.from, segment.to]
      locations.forEach((location, index) => {
        if (typeof location.latitude !== "number" || typeof location.longitude !== "number") return
        markers.push({
          id: `${focusedRoute.id}:${segment.id}:${location.id || location.name}`,
          latitude: location.latitude,
          longitude: location.longitude,
          title: location.name,
          subtitle: `${routeCopy.modes[segment.mode]} · ${index === 0 ? copy.station : copy.destination}`,
          tone: index === 0 ? "normal" : segment.mode === "bike_share" ? "bike" : "vehicle",
        })
      })
      if (segment.geometry) {
        path = [...path, ...segment.geometry]
      }
    }
  }

  if (activeLayer === "route" && routeResult?.disruptionImpact && routeResult.disruptionImpact.severity !== "none") {
    const affectedTone: MapTone = routeResult.disruptionImpact.severity === "critical"
      ? "suspended"
      : routeResult.disruptionImpact.severity === "stale"
        ? "delayed"
        : "delayed"
    for (const station of routeResult.disruptionImpact.affectedStations) {
      if (typeof station.latitude !== "number" || typeof station.longitude !== "number") continue
      markers.push({
        id: `affected:${station.id || station.name}`,
        latitude: station.latitude,
        longitude: station.longitude,
        title: station.name,
        subtitle: routeCopy.affectedArea,
        tone: affectedTone,
      })
    }
  }

  if (activeLayer === "coverage" && selectedCoverageArea) {
    const coverageOptions: Array<{ kind: string; option: MobilityCoverageOption | null; tone: MapTone }> = [
      { kind: "station", option: selectedCoverageArea.nearestStation, tone: "normal" },
      { kind: "bus", option: selectedCoverageArea.nearestBusStop, tone: "stop" },
      { kind: "demand", option: selectedCoverageArea.nearestDemandTransport, tone: "vehicle" },
      { kind: "bike", option: selectedCoverageArea.nearestBikeShare, tone: "bike" },
    ]
    for (const { kind, option, tone } of coverageOptions) {
      if (!option) continue
      markers.push({
        id: `coverage:${kind}:${option.id}`,
        latitude: option.coordinates.latitude,
        longitude: option.coordinates.longitude,
        title: option.name,
        subtitle: `${coverageCopy.modes[kind === "station" ? "railway" : kind === "demand" ? "demand_transport" : kind === "bike" ? "bike_share" : "bus"]} · ${option.distanceMeters} m ${coverageCopy.straightLine}`,
        tone,
      })
    }
  }
  if (activeLayer === "coverage" && coverageCenter) {
    markers.push({
      id: "coverage-center",
      latitude: coverageCenter.latitude,
      longitude: coverageCenter.longitude,
      title: coverageCopy.centerSelected,
      tone: "vehicle",
    })
  }

  const coverageCircles: CoverageCircle[] = activeLayer === "coverage"
    ? (coverageResult?.areas || []).map((area) => ({
        id: area.id,
        center: [area.center.latitude, area.center.longitude],
        radius: area.radiusMeters,
        tone: area.level,
        selected: area.id === selectedCoverageArea?.id,
        onSelect: () => void selectCoverageArea(area),
      }))
    : []

  const selection = activeLayer === "rail" ? railwayId : activeLayer === "bus" ? routeId : activeLayer === "bike" ? providerId : activeLayer === "coverage" ? `${coverageCenter?.latitude || ""}:${coverageCenter?.longitude || ""}` : focusedRoute?.id || ""
  // Live vehicles are excluded so a refresh never yanks the viewport away from the user.
  const staticCount =
    activeLayer === "rail" ? stations.length : activeLayer === "bus" ? stops.length : activeLayer === "bike" ? bikeStations.length : activeLayer === "coverage" ? coverageCircles.length : routeResult?.routes.length || 0
  const boundsKey = `${activeLayer}-${selection}-${staticCount}`
  const layers: { id: LayerId; label: string; icon: typeof TrainFront }[] = [
    { id: "rail", label: copy.rail, icon: TrainFront },
    { id: "bus", label: copy.bus, icon: BusFront },
    { id: "bike", label: copy.bike, icon: Bike },
    { id: "route", label: routeCopy.routeTab, icon: RouteIcon },
    { id: "demand", label: routeCopy.demandTab, icon: BusFront },
    { id: "coverage", label: coverageCopy.title, icon: CircleDot },
  ]
  const legend =
    activeLayer === "rail"
      ? [
          { tone: "#10b981", label: copy.statusNormal },
          { tone: "#f59e0b", label: copy.statusDelayed },
          { tone: "#ef4444", label: copy.statusSuspended },
          ...(showTrains ? [{ tone: "#2563eb", label: copy.liveTrain }] : []),
        ]
      : activeLayer === "bus"
        ? [
            { tone: "#0891b2", label: copy.busStop },
            { tone: "#2563eb", label: copy.liveBus },
          ]
        : activeLayer === "bike"
          ? [{ tone: "#65a30d", label: copy.bikeStation }]
          : activeLayer === "coverage"
            ? [
                { tone: "#16a34a", label: coverageCopy.multiple },
                { tone: "#eab308", label: coverageCopy.limited },
                { tone: "#f97316", label: coverageCopy.low },
                { tone: "#64748b", label: coverageCopy.limitedData },
              ]
            : [
              { tone: "#10b981", label: routeCopy.origin },
              { tone: "#2563eb", label: routeCopy.destination },
              ...(routeResult?.disruptionImpact && routeResult.disruptionImpact.severity !== "none"
                ? [{ tone: routeResult.disruptionImpact.severity === "critical" ? "#ef4444" : "#f59e0b", label: routeCopy.affectedArea }]
                : []),
            ]

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside className="flex max-h-[38dvh] shrink-0 flex-col gap-4 overflow-x-hidden overflow-y-auto border-b border-border/60 bg-background/80 p-4 lg:max-h-none lg:w-80 lg:border-b-0 lg:border-r lg:p-5">
        <div>
          <h1 className="text-lg font-bold tracking-tight">{copy.title}</h1>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{copy.description}</p>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-xl border border-border/70 bg-muted/40 p-1">
          {layers.map((item) => {
            const LayerIcon = item.icon
            const isActive = item.id === activeLayer
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (hasRouteContext) {
                    const nextUrl = new URL(window.location.href)
                    for (const key of ["origin", "destination", "routeId", "segmentId", "disruptionLineId", "whatIf", "demand"]) nextUrl.searchParams.delete(key)
                    window.history.replaceState(null, "", nextUrl)
                    window.dispatchEvent(new PopStateEvent("popstate"))
                  }
                  setLayer(item.id)
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive ? "bg-background text-blue-700 shadow-sm dark:text-blue-300" : "text-muted-foreground hover:bg-background/60"
                }`}
              >
                <LayerIcon className="size-3.5" aria-hidden="true" />
                {item.label}
              </button>
            )
          })}
        </div>

        {activeLayer === "rail" && (
          <div className="space-y-3">
            <label className="grid gap-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><Search className="size-3.5" /> {copy.searchPlaceholder}</span>
              <input
                value={railwayQuery}
                onChange={(event) => setRailwayQuery(event.target.value)}
                placeholder={copy.searchPlaceholder}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><TrainFront className="size-3.5" /> {copy.railway}</span>
              <select
                value={railwayId}
                onChange={(event) => void selectRailway(event.target.value)}
                className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">{copy.selectRailway} ({filteredRailways.length})</option>
                {filteredRailways.map((railway) => (
                  <option key={railway.id} value={railway.id}>{railway.title} · {railway.operator} ({railway.stationCount})</option>
                ))}
              </select>
            </label>

            {railwayId && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowTrains((current) => !current)}
                  aria-pressed={showTrains}
                  className={`flex h-10 w-full items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    showTrains
                      ? "border-blue-600/40 bg-blue-500/10 text-blue-700 dark:text-blue-300"
                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <TrainFront className="size-3.5" aria-hidden="true" />
                  {copy.showTrains}
                  {showTrains && <span className="ml-auto tabular-nums">{trains.length}</span>}
                </button>
                {showTrains && trains.length === 0 && (
                  <p className="text-[11px] leading-4 text-muted-foreground">{copy.noLiveTrains}</p>
                )}
              </div>
            )}
          </div>
        )}

        {activeLayer === "bus" && (
          <div className="space-y-3">
            <label className="grid gap-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><Search className="size-3.5" /> {copy.searchPlaceholder}</span>
              <input
                value={routeQuery}
                onChange={(event) => setRouteQuery(event.target.value)}
                placeholder={copy.searchPlaceholder}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><BusFront className="size-3.5" /> {copy.route}</span>
              <select
                value={routeId}
                onChange={(event) => void selectRoute(event.target.value)}
                className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">{copy.selectRoute} ({filteredRoutes.length})</option>
                {filteredRoutes.map((route) => (
                  <option key={route.id} value={route.id}>{route.title} · {route.origin} → {route.destination}</option>
                ))}
              </select>
            </label>
            {routeId && <p className="text-[11px] leading-4 text-muted-foreground">{copy.liveHint}</p>}
          </div>
        )}

        {activeLayer === "bike" && (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              void loadBikeStations()
            }}
          >
            <label className="grid gap-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><Bike className="size-3.5" /> {copy.provider}</span>
              <select
                value={providerId}
                onChange={(event) => setProviderId(event.target.value)}
                className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
              >
                {providers.length === 0 && <option value="docomo-tokyo">{copy.loading}</option>}
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>{provider.name} · {provider.area}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-semibold">
              <span className="flex items-center gap-1.5"><Search className="size-3.5" /> {copy.searchPlaceholder}</span>
              <input
                value={bikeQuery}
                onChange={(event) => setBikeQuery(event.target.value)}
                placeholder={copy.searchPlaceholder}
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <Button type="submit" disabled={loading} className="h-10 w-full gap-2 rounded-lg">
              {loading ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              {copy.refresh}
            </Button>
          </form>
        )}

        {(activeLayer === "route" || activeLayer === "demand") && (
          <RoutePlanner
            key={locationSearch}
            compact
            autoSearch={hasRouteQuery}
            initialOrigin={initialOrigin}
            initialDestination={initialDestination}
            initialDate={routeParams.get("date") || undefined}
            initialSelectedRouteId={routeParams.get("routeId")}
            disruptionContext={disruptionContext}
            demandTransportOnly={activeLayer === "demand"}
            onResult={(result) => {
              setRouteResult(result)
              const affectedSegmentIds = new Set(result.disruptionImpact?.affectedSegments.map((segment) => segment.id) || [])
              const impactedRoute = result.routes.find((route) => route.segments.some((segment) => affectedSegmentIds.has(segment.id)))
              const selectedRoute = result.routes.find((route) => route.id === routeParams.get("routeId")) || impactedRoute || result.routes[0] || null
              setFocusedRoute(selectedRoute)
              const selectedSegment = selectedRoute?.segments.find((segment) => segment.id === routeParams.get("segmentId"))
              const point = selectedSegment && typeof selectedSegment.from.latitude === "number" && typeof selectedSegment.from.longitude === "number"
                ? [selectedSegment.from.latitude, selectedSegment.from.longitude] as [number, number]
                : selectedSegment && typeof selectedSegment.to.latitude === "number" && typeof selectedSegment.to.longitude === "number"
                  ? [selectedSegment.to.latitude, selectedSegment.to.longitude] as [number, number]
                  : null
              setFocusPoint(point)
              setFocusKey(selectedSegment ? `${selectedRoute?.id}:${selectedSegment.id}` : "")
            }}
            onSegmentSelect={(route, segmentId) => {
              setFocusedRoute(route)
              const segment = route.segments.find((item) => item.id === segmentId)
              const point = segment && typeof segment.from.latitude === "number" && typeof segment.from.longitude === "number"
                ? [segment.from.latitude, segment.from.longitude] as [number, number]
                : segment && typeof segment.to.latitude === "number" && typeof segment.to.longitude === "number"
                  ? [segment.to.latitude, segment.to.longitude] as [number, number]
                  : null
              setFocusPoint(point)
              setFocusKey(`${route.id}:${segmentId}:${Date.now()}`)
            }}
          />
        )}

        {activeLayer === "coverage" && (
          <MobilityCoveragePanel
            center={coverageCenter}
            onCenterChange={(center) => {
              setCoverageCenter(center)
              setCoverageResult(null)
              setSelectedCoverageArea(null)
              setCoverageExplanation(null)
              coverageExplanationRequest.current += 1
            }}
            onResult={(result) => {
              setCoverageResult(result)
            }}
            selectedAreaId={selectedCoverageArea?.id || null}
            onAreaSelect={(area, radiusMeters) => void selectCoverageArea(area, radiusMeters)}
            explanation={coverageExplanation}
            explanationLoading={coverageExplanationLoading}
          />
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0" /> {error}
          </div>
        )}

        <div className="rounded-lg border border-border/70 bg-card p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{copy.legend}</p>
          <ul className="mt-2 space-y-1.5">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-xs">
                <span className="size-2.5 rounded-full" style={{ background: item.tone }} />
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <Badge variant="outline" className="w-fit gap-1.5 text-[11px]">
          <MapPin className="size-3" /> {markers.length} {copy.plotted}
        </Badge>
      </aside>

      <div className="relative isolate min-h-[32dvh] flex-1 lg:min-h-0">
        {focusedRoute && !loading && <p className="pointer-events-none absolute bottom-3 left-3 right-3 z-1000 border border-border bg-background/95 p-2 text-xs">{focusedRoute.integrity === "verified" ? getAssistantCopy(locale).static : getAssistantCopy(locale).incomplete}</p>}
        <TransitMap
          markers={markers}
          path={path}
          dark={darkMode}
          boundsKey={boundsKey}
          focusPoint={focusPoint}
          focusKey={focusKey}
          coverageCircles={coverageCircles}
          onMapClick={activeLayer === "coverage" ? ([latitude, longitude]) => {
            setCoverageCenter({ latitude, longitude })
            setCoverageResult(null)
            setSelectedCoverageArea(null)
          } : undefined}
        />
        {markers.length === 0 && (
          <div className="pointer-events-none absolute left-1/2 top-4 z-1000 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-lg border border-border bg-background/95 p-3 text-center shadow-sm">
            <p className="flex items-center justify-center gap-2 text-sm font-semibold">
              {loading ? <LoaderCircle className="size-4 animate-spin" /> : <MapPin className="size-4" />}
              {loading ? copy.loading : copy.emptyTitle}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {selection && !loading ? copy.noCoordinates : copy.emptyDescription}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
