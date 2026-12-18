"use client"

import { useSyncExternalStore } from "react"

const key = "michiflow-theme:v1"
const event = "michiflow:theme-change"
let fallback = "light"
function snapshot() {
  try { const stored = window.localStorage.getItem(key); return stored === "dark" || stored === "light" ? stored : fallback } catch { return fallback }
}
function serverSnapshot() { return "light" }
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener)
  window.addEventListener(event, listener)
  return () => { window.removeEventListener("storage", listener); window.removeEventListener(event, listener) }
}
export function useDarkMode() {
  const theme = useSyncExternalStore(subscribe, snapshot, serverSnapshot)
  function setDarkMode(value: boolean | ((current: boolean) => boolean)) {
    const enabled = typeof value === "function" ? value(snapshot() === "dark") : value
    fallback = enabled ? "dark" : "light"
    try { window.localStorage.setItem(key, fallback) } catch { }
    window.dispatchEvent(new Event(event))
  }
  return [theme === "dark", setDarkMode] as const
}