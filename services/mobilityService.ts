const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"

import type { MobilityCoverageArea, MobilityCoverageResponse, RouteSearchRequest, RouteSearchResponse, RouteSimulationRequest, RouteSimulationResponse } from "@/lib/routes"

export type RailwayOption = {
  id: string
  operator: string
  title: string
  titleEn: string
}

export type StationOption = {
  id: string
  title: string
  titleEn: string
  code?: string
  railway?: string
  latitude: number | null
  longitude: number | null
}

export type StationTimetableEntry = {
  id: string
  arrivalTime: string
  departureTime: string
  calendar: string
  direction: string
  destination: string
  trainNumber: string
  trainType: string
}

export type AirportOption = {
  id: string
  code: string
  title: string
  titleEn: string
}

export type LiveFlight = {
  id: string
  actualTime: string
  airline: string
  aircraftType: string
  airport: string
  checkInCounters: string[]
  flightNumbers: string[]
  gate: string
  scheduledTime: string
  status: string
  terminal: string
  updatedAt: string
  validUntil: string
}

export type AirportTerminal = {
  id: string
  title: string
  titleEn: string
}

export type FlightSchedule = {
  id: string
  airline: string
  airport: string
  calendar: string
  flightNumbers: string[]
  time: string
  validFrom: string
  validTo: string
}

export type FlightDirection = "arrival" | "departure"

export type BusRouteOption = {
  id: string
  title: string
  note: string
  operator: string
  direction: string
  origin: string
  destination: string
  stopCount: number
}

export type BusStopOption = {
  id: string
  index: number
  title: string
  latitude: number | null
  longitude: number | null
}

export type BusTimetableEntry = {
  id: string
  arrivalTime: string
  calendar: string
  canGetOff: boolean | null
  canGetOn: boolean | null
  departureTime: string
  destination: string
  isMidnight: boolean
  note: string
}

export type LiveBus = {
  id: string
  busNumber: string
  fromStop: string
  latitude: number | null
  longitude: number | null
  operator: string
  startingBusstopPoleOrder: number | null
  toStop: string
  updatedAt: string
}

export type FerryRouteOption = {
  id: string
  title: string
  operator: string
  origin: string
  destination: string
  portCount: number
}

export type FerryPortOption = {
  id: string
  index: number
  title: string
  latitude: number | null
  longitude: number | null
}

export type FerryTimetableEntry = {
  id: string
  arrivalTime: string
  departureTime: string
  destination: string
  headsign: string
  origin: string
  serviceId: string
  stopSequence: number
}

export type BikeShareProvider = {
  id: string
  name: string
  area: string
  attribution: string
  license: string
}

export type BikeShareStation = {
  id: string
  name: string
  address: string
  latitude: number | null
  longitude: number | null
  capacity: number | null
  bikesAvailable: number | null
  docksAvailable: number | null
  isInstalled: boolean | null
  isRenting: boolean | null
  isReturning: boolean | null
  lastReported: number | null
  freshness: "fresh" | "stale" | "expired" | "unknown"
  sourceTimestamp: string | null
  retrievedAt: string
  expiresAt: string | null
  rentalUri: string
  distanceKm?: number
}

export type BikeShareSearchResult = {
  provider: BikeShareProvider
  stations: BikeShareStation[]
  total: number
  updatedAt: number | null
}

export type BikeShareSearch = {
  provider: string
  query?: string
  latitude?: number
  longitude?: number
  limit?: number
}

export class MobilityRequestError extends Error {
  constructor(
    public status: number,
    public code: string
  ) {
    super(`Mobility request failed (${status}): ${code}`)
    this.name = "MobilityRequestError"
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    cache: "no-store",
    signal,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null
    throw new MobilityRequestError(response.status, body?.error || "UNKNOWN_ERROR")
  }

  return response.json() as Promise<T>
}

export function fetchRailways(signal?: AbortSignal) {
  return getJson<RailwayOption[]>("/api/railways", signal)
}

export function fetchStations(railway: string, signal?: AbortSignal) {
  return getJson<StationOption[]>(
    `/api/stations?railway=${encodeURIComponent(railway)}`,
    signal
  )
}

export function fetchStationTimetable(
  railway: string,
  station: string,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({ railway, station })
  return getJson<StationTimetableEntry[]>(`/api/station-timetable?${query}`, signal)
}

export type MappableRailway = RailwayOption & { stationCount: number }

/** Only returns railways whose operator publishes station coordinates. */
export function fetchMappableRailways(signal?: AbortSignal) {
  return getJson<MappableRailway[]>("/api/map/railways", signal)
}

export function fetchMappableStations(railway: string, signal?: AbortSignal) {
  return getJson<StationOption[]>(
    `/api/map/stations?railway=${encodeURIComponent(railway)}`,
    signal
  )
}

export type LiveTrain = {
  id: string
  trainNumber: string
  trainType: string
  destination: string
  direction: string
  delaySeconds: number | null
  freshness: string
  positionType: "station_derived"
  carComposition: number | null
  updatedAt: string
  latitude: number
  longitude: number
  betweenStations: boolean
  fromStation: string
  toStation: string
}

export function fetchLiveTrains(railway: string, signal?: AbortSignal) {
  return getJson<LiveTrain[]>(
    `/api/map/trains?railway=${encodeURIComponent(railway)}`,
    signal
  )
}

export function fetchAirports(signal?: AbortSignal) {
  return getJson<AirportOption[]>("/api/airports", signal)
}

export function fetchFlights(
  airport: string,
  type: FlightDirection,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({ airport, type })
  return getJson<LiveFlight[]>(`/api/flights?${query}`, signal)
}

export function fetchAirportTerminals(airport: string, signal?: AbortSignal) {
  return getJson<AirportTerminal[]>(
    `/api/airport-terminals?airport=${encodeURIComponent(airport)}`,
    signal
  )
}

export function fetchFlightSchedules(
  airport: string,
  type: FlightDirection,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({ airport, type })
  return getJson<FlightSchedule[]>(`/api/flight-schedules?${query}`, signal)
}

export function fetchBusRoutes(signal?: AbortSignal) {
  return getJson<BusRouteOption[]>("/api/bus-routes", signal)
}

export function fetchBusStops(route: string, signal?: AbortSignal) {
  return getJson<BusStopOption[]>(
    `/api/bus-stops?route=${encodeURIComponent(route)}`,
    signal
  )
}

export function fetchBusStopTimetable(
  route: string,
  stop: string,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({ route, stop })
  return getJson<BusTimetableEntry[]>(`/api/bus-stop-timetable?${query}`, signal)
}

export function fetchLiveBuses(route: string, signal?: AbortSignal) {
  return getJson<LiveBus[]>(`/api/buses?route=${encodeURIComponent(route)}`, signal)
}

export function fetchFerryRoutes(signal?: AbortSignal) {
  return getJson<FerryRouteOption[]>("/api/ferry-routes", signal)
}

export function fetchFerryPorts(route: string, signal?: AbortSignal) {
  return getJson<FerryPortOption[]>(
    `/api/ferry-ports?route=${encodeURIComponent(route)}`,
    signal
  )
}

export function fetchFerryTimetable(
  route: string,
  port: string,
  date: string,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({ route, port, date })
  return getJson<FerryTimetableEntry[]>(`/api/ferry-timetable?${query}`, signal)
}

export function fetchBikeShareProviders(signal?: AbortSignal) {
  return getJson<BikeShareProvider[]>("/api/bike-share/providers", signal)
}

export function fetchBikeShareStations(search: BikeShareSearch, signal?: AbortSignal) {
  const query = new URLSearchParams({ provider: search.provider })
  if (search.query) query.set("query", search.query)
  if (search.latitude !== undefined) query.set("latitude", String(search.latitude))
  if (search.longitude !== undefined) query.set("longitude", String(search.longitude))
  if (search.limit !== undefined) query.set("limit", String(search.limit))
  return getJson<BikeShareSearchResult>(`/api/bike-share/stations?${query}`, signal)
}

export async function fetchRouteOptions(
  search: RouteSearchRequest,
  signal?: AbortSignal
): Promise<RouteSearchResponse> {
  const response = await fetch(`${BACKEND_URL}/api/routes/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal,
    body: JSON.stringify(search),
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null
    throw new MobilityRequestError(response.status, body?.error || "ROUTE_SEARCH_FAILED")
  }
  return response.json() as Promise<RouteSearchResponse>
}

export async function fetchRouteSimulation(
  search: RouteSimulationRequest,
  signal?: AbortSignal
): Promise<RouteSimulationResponse> {
  const response = await fetch(`${BACKEND_URL}/api/routes/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal,
    body: JSON.stringify(search),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null
    throw new MobilityRequestError(response.status, body?.error || "ROUTE_SIMULATION_FAILED")
  }
  return response.json() as Promise<RouteSimulationResponse>
}

export function fetchMobilityCoverage(
  latitude: number,
  longitude: number,
  radiusMeters: number,
  signal?: AbortSignal
) {
  const query = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    radius: String(radiusMeters),
  })
  return getJson<MobilityCoverageResponse>(`/api/map/coverage?${query}`, signal)
}

export async function fetchMobilityCoverageExplanation(
  latitude: number,
  longitude: number,
  radiusMeters: number,
  areaId: string,
  locale: string,
  signal?: AbortSignal
) {
  const response = await fetch(`${BACKEND_URL}/api/map/coverage/explanation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal,
    body: JSON.stringify({ latitude, longitude, radiusMeters, areaId, locale }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null
    throw new MobilityRequestError(response.status, body?.error || "COVERAGE_EXPLANATION_FAILED")
  }
  return response.json() as Promise<{ explanation: string | null; area: MobilityCoverageArea }>
}

export type PathwayStation = {
  id: string
  name: string
  nameEn: string
  nameJa: string
  operator: string
  lines: string[]
  nodeCount: number
  pathwayCount: number
  levelCount: number
  wheelchairAccessible: boolean | null
  elevatorCount: number
  escalatorCount: number
  accessibleRestroomCount: number | null
  entrances: Array<{ id: string; name: string }>
  platforms: Array<{ id: string; name: string; line: string }>
}

export type PathwayNode = {
  id: string
  name: string
  nameEn: string
  nodeType: string
  levelId: string
  wheelchairAccessible: boolean | null
  latitude: number | null
  longitude: number | null
  description: string
}

export type PathwayLevel = {
  id: string
  name: string
  index: number
  description: string
}

export type StationPathwayDetail = {
  stationId: string
  stationName: string
  stationNameEn: string
  operator: string
  lines: string[]
  levels: PathwayLevel[]
  nodes: PathwayNode[]
  pathways: Array<{
    id: string
    fromNodeId: string
    toNodeId: string
    mode: string
    isBidirectional: boolean
    lengthMeters: number
    traversalTimeSeconds: number
    stairCount: number
    maxSlope: number
    wheelchairAccessible: boolean | null
  }>
  accessibility: {
    wheelchairAccessible: boolean | null
    elevatorCount: number
    escalatorCount: number
    accessibleRestroomCount: number | null
    platformSummary: string
    notes: string[]
  }
  accessibilityFacts?: Record<string, unknown>
}

export type StationPathwayStep = {
  stepNumber: number
  instruction: { vi: string; en: string; ja: string }
  fromNode: { id: string; name: string; type: string; level: string }
  toNode: { id: string; name: string; type: string; level: string }
  pathwayMode: string
  modeLabel: { vi: string; en: string; ja: string }
  traversalTimeSeconds: number
  distanceMeters: number
  stairCount: number
  maxSlope: number
  wheelchairAccessible: boolean | null
}

export type StationPathwayRouteRequest = {
  station: string
  origin?: string
  destination?: string
  wheelchair?: boolean
  avoidStairs?: boolean
  preferElevators?: boolean
}

export type StationPathwayRouteResponse = {
  status: "found" | "path_not_found" | "nodes_not_resolved" | "station_not_found"
  station: string
  stationName?: string
  stationNameEn?: string
  origin?: string
  originNode?: PathwayNode
  destination?: string
  destinationNode?: PathwayNode
  totalDistanceMeters?: number
  totalTraversalTimeSeconds?: number
  wheelchairAccessible?: boolean | null
  stairFree?: boolean
  elevatorUsed?: boolean
  stepCount?: number
  steps?: StationPathwayStep[]
  accessibilitySummary?: {
    wheelchairAccessible: boolean | null
    elevatorCount: number
    escalatorCount: number
    accessibleRestroomCount: number | null
    platformSummary: string
    notes: string[]
  }
  message?: string
  availableEntrances?: Array<{ id: string; name: string }>
  availablePlatforms?: Array<{ id: string; name: string; line: string }>
}

export function fetchPathwayStations(signal?: AbortSignal) {
  return getJson<PathwayStation[]>("/api/station-pathways/stations", signal)
}

export function fetchPathwayStationDetail(stationId: string, signal?: AbortSignal) {
  return getJson<StationPathwayDetail>(`/api/station-pathways/stations/${encodeURIComponent(stationId)}`, signal)
}

export async function fetchStationIndoorRoute(
  request: StationPathwayRouteRequest,
  signal?: AbortSignal
): Promise<StationPathwayRouteResponse> {
  const response = await fetch(`${BACKEND_URL}/api/station-pathways/route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal,
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null
    throw new MobilityRequestError(response.status, body?.error || "PATHWAY_ROUTE_FAILED")
  }
  return response.json() as Promise<StationPathwayRouteResponse>
}
