"use client"

import { useSyncExternalStore } from "react"
import { savedPlaceTypes, type SavedPlace, type SavedPlaceInput, type SavedPlaceType } from "@/lib/savedPlaces"

const storageKey = "michiflow-saved-places:v1"
const changeEvent = "michiflow:saved-places-change"

function isSavedPlaceType(value: unknown): value is SavedPlaceType {
  return typeof value === "string" && savedPlaceTypes.includes(value as SavedPlaceType)
}

function parseSnapshot(snapshot: string): SavedPlace[] {
  try {
    const values: unknown = JSON.parse(snapshot)
    if (!Array.isArray(values)) return []
    return values.filter((value): value is SavedPlace => Boolean(
      value
      && typeof value.id === "string"
      && typeof value.name === "string"
      && isSavedPlaceType(value.type)
      && Number.isFinite(value.latitude)
      && Number.isFinite(value.longitude)
      && value.latitude >= -90 && value.latitude <= 90
      && value.longitude >= -180 && value.longitude <= 180
      && typeof value.address === "string"
    )).slice(0, 50)
  } catch {
    return []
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
  return window.localStorage.getItem(storageKey) || "[]"
}

function getServerSnapshot() {
  return "[]"
}

function persist(places: SavedPlace[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(places))
  window.dispatchEvent(new Event(changeEvent))
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `place-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function useSavedPlaces() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const places = parseSnapshot(snapshot)

  function savePlace(input: SavedPlaceInput, id = createId()) {
    const nextPlace: SavedPlace = { ...input, id }
    const current = parseSnapshot(getSnapshot())
    persist([...current.filter((place) => place.id !== id), nextPlace])
    return nextPlace
  }

  function deletePlace(id: string) {
    persist(parseSnapshot(getSnapshot()).filter((place) => place.id !== id))
  }

  return { places, savePlace, deletePlace }
}