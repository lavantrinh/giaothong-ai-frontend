"use client"

import { useSyncExternalStore } from "react"
import {
  defaultAccessibilityPreferences,
  type AccessibilityPreferences,
  type RoutePreference,
} from "@/lib/routes"

export type MobilityPreferences = {
  routePreference: RoutePreference
  accessibilityPreferences: AccessibilityPreferences
}

const storageKey = "michiflow-mobility-preferences:v1"
const changeEvent = "michiflow:mobility-preferences-change"
export const mobilityRoutePreferences: RoutePreference[] = [
  "fastest",
  "fewest_transfers",
  "least_walking",
  "most_accessible",
  "lower_disruption_risk",
  "simple",
  "lower_cost",
]
const routePreferences = new Set<RoutePreference>(mobilityRoutePreferences)
const defaultPreferences: MobilityPreferences = {
  routePreference: "fastest",
  accessibilityPreferences: defaultAccessibilityPreferences,
}

function parseSnapshot(snapshot: string): MobilityPreferences {
  try {
    const value: unknown = JSON.parse(snapshot)
    if (!value || typeof value !== "object") return defaultPreferences
    const record = value as Record<string, unknown>
    const accessibility = record.accessibilityPreferences && typeof record.accessibilityPreferences === "object"
      ? record.accessibilityPreferences as Record<string, unknown>
      : {}
    return {
      routePreference: routePreferences.has(record.routePreference as RoutePreference)
        ? record.routePreference as RoutePreference
        : "fastest",
      accessibilityPreferences: Object.fromEntries(
        Object.keys(defaultAccessibilityPreferences).map((key) => [
          key,
          accessibility[key] === true,
        ]),
      ) as AccessibilityPreferences,
    }
  } catch {
    return defaultPreferences
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener)
  window.addEventListener(changeEvent, listener)
  return () => {
    window.removeEventListener("storage", listener)
    window.removeEventListener(changeEvent, listener)
  }
}

function getSnapshot() {
  return window.localStorage.getItem(storageKey) || "{}"
}

function getServerSnapshot() {
  return "{}"
}

function updatePreferences(update: (current: MobilityPreferences) => MobilityPreferences) {
  const next = update(parseSnapshot(getSnapshot()))
  window.localStorage.setItem(storageKey, JSON.stringify(next))
  window.dispatchEvent(new Event(changeEvent))
}

export function useMobilityPreferences() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const preferences = parseSnapshot(snapshot)
  return {
    preferences,
    setRoutePreference: (routePreference: RoutePreference) => {
      if (!routePreferences.has(routePreference)) return
      updatePreferences((current) => ({ ...current, routePreference }))
    },
    setAccessibilityPreferences: (accessibilityPreferences: AccessibilityPreferences) => {
      updatePreferences((current) => ({ ...current, accessibilityPreferences }))
    },
    resetPreferences: () => {
      window.localStorage.removeItem(storageKey)
      window.dispatchEvent(new Event(changeEvent))
    },
  }
}
