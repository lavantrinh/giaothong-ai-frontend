"use client"

import { useState } from "react"
import { LoaderCircle, LocateFixed, RefreshCw } from "lucide-react"
import type { MobilityCoverageArea, MobilityCoverageResponse } from "@/lib/routes"
import { fetchMobilityCoverage } from "@/services/mobilityService"
import { useI18n } from "@/lib/i18n"
import { useCoverageCopy } from "@/lib/coverageI18n"
import { useRouteCopy } from "@/lib/routeI18n"

export type CoverageCenter = { latitude: number; longitude: number }

interface MobilityCoveragePanelProps {
  center: CoverageCenter | null
  onCenterChange: (center: CoverageCenter) => void
  onResult: (response: MobilityCoverageResponse | null) => void
  selectedAreaId: string | null
  onAreaSelect: (area: MobilityCoverageArea, radiusMeters?: number) => void
  explanation: string | null
  explanationLoading: boolean
  emptyCenterLabel?: string
}

function distance(value: number) {
  return value < 1000 ? `${value} m` : `${(value / 1000).toFixed(2)} km`
}

function areaLabel(area: MobilityCoverageArea, copy: ReturnType<typeof useCoverageCopy>) {
  if (area.level === "multiple_options") return copy.multiple
  if (area.level === "limited_options") return copy.limited
  if (area.level === "low_coverage") return copy.low
  return copy.limitedData
}

export function MobilityCoveragePanel({
  center,
  onCenterChange,
  onResult,
  selectedAreaId,
  onAreaSelect,
  explanation,
  explanationLoading,
  emptyCenterLabel,
}: MobilityCoveragePanelProps) {
  const { locale } = useI18n()
  const copy = useCoverageCopy(locale)
  const routeCopy = useRouteCopy(locale)
  const [radius, setRadius] = useState(1000)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<MobilityCoverageResponse | null>(null)
  const selectedArea = result?.areas.find((area) => area.id === selectedAreaId) || result?.areas[0] || null

  async function analyze() {
    if (!center || loading) return
    setLoading(true)
    setError(null)
    try {
      const response = await fetchMobilityCoverage(center.latitude, center.longitude, radius)
      setResult(response)
      onResult(response)
      if (response.areas[0]) onAreaSelect(response.areas[0], response.radiusMeters)
    } catch {
      setError(copy.loadError)
      setResult(null)
      onResult(null)
    } finally {
      setLoading(false)
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      setError(copy.locateError)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onCenterChange({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        setError(null)
      },
      () => setError(copy.locateError),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    )
  }

  const nearestOptions = selectedArea ? [
    [copy.nearestStation, selectedArea.nearestStation],
    [copy.nearestBus, selectedArea.nearestBusStop],
    [copy.nearestDemand, selectedArea.nearestDemandTransport],
    [copy.nearestBike, selectedArea.nearestBikeShare],
  ] as const : []

  return (
    <section className="space-y-3 border-t border-border pt-3">
      <div>
        <h2 className="text-sm font-bold">{copy.title}</h2>
        <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{copy.description}</p>
      </div>
      <p className="text-xs text-muted-foreground">
        {center ? `${copy.centerSelected}: ${center.latitude.toFixed(5)}, ${center.longitude.toFixed(5)}` : emptyCenterLabel || copy.chooseCenter}
      </p>
      <label className="grid gap-1 text-xs font-medium">
        {copy.radius}
        <select value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="h-9 rounded-md border border-input bg-background px-2 text-sm font-normal">
          {[500, 1000, 2000, 5000].map((value) => <option key={value} value={value}>{distance(value)}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={locate} className="flex h-9 items-center justify-center gap-1.5 border border-border px-2 text-[11px] font-semibold hover:bg-muted">
          <LocateFixed className="size-3.5" /> {copy.locate}
        </button>
        <button type="button" disabled={!center || loading} onClick={() => void analyze()} className="flex h-9 items-center justify-center gap-1.5 bg-blue-700 px-2 text-[11px] font-semibold text-white disabled:opacity-50">
          {loading ? <LoaderCircle className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
          {loading ? copy.analyzing : copy.analyze}
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {result && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-[11px] text-muted-foreground">{copy.walkingUnavailable}</p>
          {result.status === "unavailable" && <p className="text-xs text-muted-foreground">{copy.noData}</p>}
          {result.areas.map((area, index) => {
            const selected = area.id === selectedArea?.id
            return (
              <button key={area.id} type="button" aria-pressed={selected} onClick={() => onAreaSelect(area, result.radiusMeters)} className={`w-full border px-2.5 py-2 text-left ${selected ? "border-blue-600 bg-blue-500/5" : "border-border hover:bg-muted/40"}`}>
                <span className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span>{copy.selectArea} {index + 1}</span>
                  <span className="inline-block size-2.5 rounded-full" style={{ background: area.level === "multiple_options" ? "#16a34a" : area.level === "limited_options" ? "#eab308" : area.level === "low_coverage" ? "#f97316" : "#64748b" }} />
                </span>
                <span className="mt-1 block text-[11px] text-muted-foreground">{areaLabel(area, copy)}</span>
              </button>
            )
          })}
          {selectedArea && (
            <div className="space-y-2 border-t border-border pt-2">
              {nearestOptions.map(([label, option]) => (
                <div key={label} className="text-[11px]">
                  <p className="font-semibold">{label}</p>
                  {option ? (
                    <div className="mt-0.5 space-y-0.5 text-muted-foreground">
                      <p>
                        {option.name} · {distance(option.distanceMeters)} ({copy.straightLine})
                        {option.bookingRequired === true && <span className="ml-1 font-semibold text-amber-800 dark:text-amber-300">· {routeCopy.bookingRequired}</span>}
                      </p>
                      {option.serviceHours?.length
                        ? <p>{option.serviceHours.map((hours) => [hours.day, hours.start, hours.end].filter(Boolean).join(" ")).join(", ")}</p>
                        : <p>{copy.hoursUnavailable}</p>}
                      {option.serviceFrequency ? <p>{option.serviceFrequency}</p> : <p>{copy.frequencyUnavailable}</p>}
                    </div>
                  ) : (
                    <p className="mt-0.5 text-muted-foreground">{copy.noConfirmedOption}</p>
                  )}
                </div>
              ))}
              {selectedArea.lastUpdated && <p className="text-[10px] text-muted-foreground">{copy.lastUpdated}: {new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(new Date(selectedArea.lastUpdated))}</p>}
              {selectedArea.serviceAvailability && <p className="text-[10px] text-muted-foreground">{Object.entries(selectedArea.serviceAvailability).filter(([, status]) => status !== "available").map(([mode]) => `${copy.modes[mode] || mode}: ${copy.dataUnavailable}`).join(" · ")}</p>}
              <div className="border-t border-border pt-2">
                <h3 className="text-[11px] font-semibold">{copy.aiExplanation}</h3>
                {explanationLoading && <p className="mt-1 text-[11px] text-muted-foreground">{copy.explanationLoading}</p>}
                {!explanationLoading && explanation && <p className="mt-1 text-xs leading-5">{explanation}</p>}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
