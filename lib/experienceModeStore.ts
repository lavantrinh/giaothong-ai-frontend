"use client"

import { useSyncExternalStore } from "react"

export type ExperienceModes = {
  touristMode: boolean
  easyMobilityMode: boolean
}

const storageKey = "michiflow-experience-modes:v1"
const changeEvent = "michiflow:experience-modes-change"
const emptyModes: ExperienceModes = { touristMode: false, easyMobilityMode: false }

function parseSnapshot(snapshot: string): ExperienceModes {
  try {
    const value: unknown = JSON.parse(snapshot)
    if (!value || typeof value !== "object") return emptyModes
    const modes = value as Record<string, unknown>
    return {
      touristMode: modes.touristMode === true,
      easyMobilityMode: modes.easyMobilityMode === true,
    }
  } catch {
    return emptyModes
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

function updateMode(key: keyof ExperienceModes, enabled: boolean) {
  const next = { ...parseSnapshot(getSnapshot()), [key]: enabled }
  window.localStorage.setItem(storageKey, JSON.stringify(next))
  window.dispatchEvent(new Event(changeEvent))
}

export function useExperienceModes() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const modes = parseSnapshot(snapshot)
  return {
    ...modes,
    setTouristMode: (enabled: boolean) => updateMode("touristMode", enabled),
    setEasyMobilityMode: (enabled: boolean) => updateMode("easyMobilityMode", enabled),
  }
}