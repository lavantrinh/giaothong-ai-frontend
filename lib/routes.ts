import type { Locale } from "@/lib/i18n"

export type RouteMode =
  | "railway"
  | "subway"
  | "bus"
  | "demand_transport"
  | "ferry"
  | "bike_share"
  | "walking"
  | "flight"

export type RoutePreference =
  | "fastest"
  | "fewest_transfers"
  | "least_walking"
  | "most_accessible"
  | "lower_disruption_risk"
  | "simple"
  | "lower_cost"

export type RoutePoint = {
  id: string | null
  name: string
  nameEn?: string
  latitude: number | null
  longitude: number | null
}

export type AccessibilityPreferences = {
  wheelchair: boolean
  stroller: boolean
  elderlyTraveler: boolean
  minimizeWalking: boolean
  avoidStairs: boolean
  preferElevators: boolean
  preferEscalators: boolean
  luggage: boolean
}

export const defaultAccessibilityPreferences: AccessibilityPreferences = {
  wheelchair: false,
  stroller: false,
  elderlyTraveler: false,
  minimizeWalking: false,
  avoidStairs: false,
  preferElevators: false,
  preferEscalators: false,
  luggage: false,
}

export type AccessibilityInformation = {
  status: "available" | "partial" | "unavailable"
  wheelchairAccessible: boolean | null
  strollerAccessible: boolean | null
  stairs: number | null
  elevators: number | null
  escalators: number | null
  accessibleEntrance: boolean | null
  platformAccessible: boolean | null
  pathways: boolean | null
  details: string[]
  source: string | null
  updatedAt: string | null
}

export type DemandTransportService = {
  id: string
  operator: string | null
  name: string
  serviceArea: Array<{ id: string | null; name: string; geometry: unknown | null }>
  bookingRequired: boolean | null
  bookingMethod: string[]
  operatingDays: string[] | null
  operatingHours: Array<{ day: string | null; start: string | null; end: string | null }>
  serviceExceptions: Array<{ date: string; operates: boolean | null; reason: string | null }>
  pickupPoints: RoutePoint[]
  dropoffPoints: RoutePoint[]
  restrictions: string[]
  source: string
  updatedAt: string | null
}

export type CoverageSourceStatus = "available" | "unavailable" | "not_configured"

export type MobilityCoverageOption = {
  id: string
  name: string
  operator: string | null
  coordinates: { latitude: number; longitude: number }
  distanceMeters: number
  distanceType: "straight_line"
  walkingDistanceMeters: null
  source: string
  updatedAt: string | null
  serviceHours: Array<{ day: string | null; start: string | null; end: string | null }> | null
  serviceFrequency: string | null
  bookingRequired?: boolean | null
  serviceArea?: string | null
}

export type MobilityCoverageArea = {
  id: string
  center: { latitude: number; longitude: number }
  radiusMeters: number
  level: "multiple_options" | "limited_options" | "low_coverage" | "limited_data"
  transportModes: RouteMode[]
  nearestStation: MobilityCoverageOption | null
  nearestBusStop: MobilityCoverageOption | null
  nearestDemandTransport: MobilityCoverageOption | null
  nearestBikeShare: MobilityCoverageOption | null
  serviceAvailability: Record<RouteMode, CoverageSourceStatus>
  lastUpdated: string | null
}

export type MobilityCoverageResponse = {
  status: "available" | "partial" | "unavailable"
  center: { latitude: number; longitude: number }
  radiusMeters: number
  areas: MobilityCoverageArea[]
  walkingDistanceSource: "unavailable"
}

export function emptyAccessibilityInformation(): AccessibilityInformation {
  return {
    status: "unavailable",
    wheelchairAccessible: null,
    strollerAccessible: null,
    stairs: null,
    elevators: null,
    escalators: null,
    accessibleEntrance: null,
    platformAccessible: null,
    pathways: null,
    details: [],
    source: null,
    updatedAt: null,
  }
}

export type RouteSegment = {
  id: string
  mode: RouteMode
  operator: string | null
  operatorId?: string
  lineId?: string | null
  routeName: string | null
  routeNameJa?: string
  from: RoutePoint
  to: RoutePoint
  departureTime: string | null
  arrivalTime: string | null
  estimatedArrivalTime?: string
  duration: number | null
  realtimeStatus: {
    status: string
    delayMinutes: number | null
    updatedAt: string | null
    availableBikes?: number | null
    availableDocks?: number | null
  }
  platform: string | null
  accessibility: AccessibilityInformation
  demandTransport: DemandTransportService | null
  geometry: [number, number][] | null
  source: string
  serviceDate?: string | null
  calendarValidated?: boolean | null
  intermediateStops?: RoutePoint[]
  freshness?: string
  timeBasis?: string
}

export type Route = {
  id: string
  departure: RoutePoint
  arrival: RoutePoint
  duration: number | null
  durationEstimated?: boolean
  transfers: number
  walkingDuration: number | null
  estimatedCost: { amount: number; currency: string } | null
  fareLookupStatus?: "available" | "not_found" | "unavailable" | "limit" | "different_date"
  fare?: {
    source: "ODPT"
    sourceId: string
    operatorId: string
    fromStation: string
    toStation: string
    sourceTimestamp: string | null
    retrievedAt: string
    validUntil: string | null
    adult: { paper: number | null; ic: number | null }
    child: { paper: number | null; ic: number | null }
  }
  reliability: { status: string; reasons: string[] }
  accessibility: AccessibilityInformation
  segments: RouteSegment[]
  integrity?: "verified" | "incomplete" | "unknown" | "stale" | "unavailable"
}

export type SimulationScenario = {
  baseRoute: Route | null
  constraints: {
    missedSegmentIds: string[]
    minimizeWalking: boolean
    missedDepartureTime?: string | null
  }
  disabledLines: string[]
  disabledStations: string[]
  preferredModes: RouteMode[]
  excludedModes: RouteMode[]
  accessibilityPreferences: AccessibilityPreferences
  timestamp: string
}

export type RouteSearchResponse = {
  status: "results" | "partial" | "no_routes" | "needs_information"
  departure?: RoutePoint
  arrival?: RoutePoint
  routes: Route[]
  preference?: RoutePreference
  accessibilityPreferences?: AccessibilityPreferences
  accessibilityWarning?: boolean
  demandTransportStatus?: "available" | "unavailable" | "empty" | "no_matches"
  demandTransportServiceAreas?: string[]
  demandTransportOnly?: boolean
  bookingRequiredOnly?: boolean
  serviceArea?: string
  missingFields?: Array<"origin" | "destination">
  unavailableModes?: string[]
  sourceErrors?: Array<{ mode: string; code: string }>
  disruptionImpact?: DisruptionImpact | null
  disruptionExplanation?: string | null
  searchContext?: {
    origin: string
    destination: string
    date: string
    preference: RoutePreference
    requestedDate?: string
    earliestDeparture?: string
    latestDeparture?: string
    earliestArrival?: string
    latestArrival?: string
    preferredModes?: RouteMode[]
    excludedModes?: RouteMode[]
  }
  recommendedRouteId?: string | null
  serviceBoundary?: "first" | "last"
  serviceDayFallback?: { serviceDate: string; after: string; lastDepartureTime: string; nextServiceDate: string }
  liveAvailabilityExcluded?: boolean
  fareRequest?: { passengerType: "adult" | "child" | "student"; ticketMethod: "paper" | "ic" | "pass" | null } | null
}

export type DisruptionStatus = {
  mode: RouteMode
  lineId: string | null
  line: string
  operator: string | null
  status: string
  delayMinutes: number | null
  affectedStations: string[]
  reason: string | null
  updatedAt: string | null
}

export type DisruptionImpact = {
  affectedSegments: RouteSegment[]
  affectedStations: RoutePoint[]
  affectedOperators: string[]
  severity: "none" | "minor" | "moderate" | "severe" | "critical" | "stale" | "unknown"
  alternativeRoutes: Route[]
  lastUpdated: string | null
  reason: string | null
  stale: boolean
  whatIf: boolean
}

export type RouteSearchRequest = {
  origin: string
  destination: string
  date?: string
  requestedDate?: string
  earliestDeparture?: string
  latestDeparture?: string
  earliestArrival?: string
  latestArrival?: string
  preferredModes?: RouteMode[]
  excludedModes?: RouteMode[]
  preference: RoutePreference
  accessibilityPreferences?: AccessibilityPreferences
  demandTransportOnly?: boolean
  bookingRequiredOnly?: boolean
  serviceArea?: string
  locale?: Locale
  disruptionContext?: {
    lineId: string
    whatIf?: boolean
  }
}

export type RouteSimulationResponse = {
  kind: "simulation"
  label: string
  status: "available" | "no_alternatives" | "base_route_unavailable"
  scenario: SimulationScenario
  currentRoute: Route | null
  alternatives: Route[]
  affectedModes: RouteMode[]
  dataTimestamp: string | null
  unavailableModes: string[]
}

export type RouteSimulationRequest = {
  origin: string
  destination: string
  baseRouteId: string
  date?: string
  preference?: RoutePreference
  locale?: Locale
  accessibilityPreferences?: AccessibilityPreferences
  constraints: SimulationScenario["constraints"]
  disabledLines: string[]
  disabledStations: string[]
  preferredModes: RouteMode[]
  excludedModes: RouteMode[]
}

export type MobilityConversationContext = {
  origin: string
  destination: string
  date?: string
  requestedDate?: string
  requestedTime?: string
  selectedRouteId: string
  routeAlternatives: Route[]
  preference?: RoutePreference
  preferredModes?: RouteMode[]
  excludedModes?: RouteMode[]
  accessibilityPreferences?: AccessibilityPreferences
  earliestDeparture?: string
  latestDeparture?: string
  earliestArrival?: string
  latestArrival?: string
}