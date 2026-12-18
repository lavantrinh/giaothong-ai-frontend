import type { AccessibilityInformation, Route, RouteMode } from "./routes"

export type RouteViewLabels = {
  duration: string
  minuteShort: string
  transfers: string
  walking: string
  cost: string
  unknown: string
  accessibilityUnknown: string
  statuses: Record<string, string>
  modes: Record<RouteMode, string>
}

export type RouteSegmentView = {
  id: string
  mode: string
  routeName: string | null
  operator: string | null
  from: string
  to: string
  departureTime: string
  arrivalTime: string
  duration: string
  status: string
  updatedAt: string | null
  delay: number | null
  accessibility: AccessibilityInformation
  source: string
  availableBikes: number | null
  availableDocks: number | null
}

export type RouteViewModel = {
  title: string
  facts: Array<{ key: string; label: string; value: string }>
  reliability: string
  segments: RouteSegmentView[]
}

export function getRouteViewModel(route: Route, labels: RouteViewLabels, locale: string): RouteViewModel
