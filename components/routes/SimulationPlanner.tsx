"use client"

import { useState } from "react"
import { LoaderCircle, Route as RouteIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { defaultAccessibilityPreferences, type Route, type RouteSearchResponse, type RouteSimulationResponse } from "@/lib/routes"
import { useSimulationCopy, type SimulationType } from "@/lib/simulationI18n"
import { fetchRouteSimulation } from "@/services/mobilityService"
import { SimulationComparison } from "./SimulationComparison"

type TargetOption = { value: string; label: string }

function optionsForScenario(type: SimulationType, route: Route, lineLabel: (segment: Route["segments"][number]) => string): TargetOption[] {
  if (type === "line") {
    return [...new Map(route.segments
      .filter((segment) => segment.mode === "railway" || segment.mode === "subway")
      .map((segment) => [segment.lineId || segment.routeName || segment.id, {
        value: segment.lineId || segment.routeName || segment.id,
        label: lineLabel(segment),
      }])).values()]
  }
  if (type === "miss_train") {
    return route.segments
      .filter((segment) => segment.mode === "railway" || segment.mode === "subway")
      .map((segment) => ({ value: segment.id, label: `${lineLabel(segment)} · ${segment.from.name} → ${segment.to.name}` }))
  }
  if (type === "station") {
    const points = route.segments.flatMap((segment) => [segment.from, ...(segment.intermediateStops || []), segment.to])
    return [...new Map(points.map((point) => [point.id || point.name, { value: point.id || point.name, label: point.name }])).values()]
  }
  return []
}

export function SimulationPlanner({ baseRoute, response }: { baseRoute: Route; response: RouteSearchResponse }) {
  const { locale } = useI18n()
  const copy = useSimulationCopy(locale)
  const [open, setOpen] = useState(false)
  const [scenarioType, setScenarioType] = useState<SimulationType>("line")
  const [target, setTarget] = useState("")
  const [simulation, setSimulation] = useState<RouteSimulationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const railSegments = baseRoute.segments.filter((segment) => segment.mode === "railway" || segment.mode === "subway")
  const options = optionsForScenario(scenarioType, baseRoute, (segment) => segment.routeName || segment.lineId || segment.operator || segment.mode)
  const selectedTarget = options.some((option) => option.value === target) ? target : options[0]?.value || ""

  async function runSimulation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)
    const accessibilityPreferences = {
      ...defaultAccessibilityPreferences,
      ...(response.accessibilityPreferences || {}),
      ...(scenarioType === "minimize_walking" ? { minimizeWalking: true } : {}),
    }
    try {
      const result = await fetchRouteSimulation({
        origin: response.searchContext?.origin || baseRoute.departure.name,
        destination: response.searchContext?.destination || baseRoute.arrival.name,
        baseRouteId: baseRoute.id,
        ...(response.searchContext?.date ? { date: response.searchContext.date } : {}),
        preference: response.searchContext?.preference || response.preference || "fastest",
        locale,
        accessibilityPreferences,
        constraints: {
          missedSegmentIds: scenarioType === "miss_train" && selectedTarget ? [selectedTarget] : [],
          minimizeWalking: scenarioType === "minimize_walking",
        },
        disabledLines: scenarioType === "line" && selectedTarget ? [selectedTarget] : [],
        disabledStations: scenarioType === "station" && selectedTarget ? [selectedTarget] : [],
        preferredModes: [],
        excludedModes: scenarioType === "avoid_bus" ? ["bus"] : [],
      })
      setSimulation(result)
    } catch {
      setSimulation(null)
      setError(copy.simulationError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="space-y-3 border-t border-border pt-3">
      <Button type="button" variant="outline" className="min-h-10 gap-2" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <RouteIcon className="size-4" aria-hidden="true" />
        {copy.action}
      </Button>
      {open && (
        <form onSubmit={runSimulation} className="grid gap-3 border-y border-border/70 py-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold">
            {copy.scenario}
            <select value={scenarioType} onChange={(event) => { setScenarioType(event.target.value as SimulationType); setTarget(""); setSimulation(null) }} className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal">
              {(Object.keys(copy.scenarios) as SimulationType[]).filter((type) => type !== "line" || railSegments.length > 0).filter((type) => type !== "miss_train" || railSegments.length > 0).map((type) => <option key={type} value={type}>{copy.scenarios[type]}</option>)}
            </select>
          </label>
          {options.length > 0 && (
            <label className="grid gap-1.5 text-xs font-semibold">
              {scenarioType === "line" ? copy.targetLine : scenarioType === "station" ? copy.targetStation : copy.selectTarget}
              <select required value={selectedTarget} onChange={(event) => setTarget(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal">
                <option value="">{copy.selectTarget}</option>
                {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          )}
          <Button type="submit" disabled={loading || ((scenarioType === "line" || scenarioType === "station" || scenarioType === "miss_train") && !selectedTarget)} className="h-10 gap-2 sm:col-span-2 sm:justify-self-end">
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : <RouteIcon className="size-4" />}
            {loading ? copy.running : copy.simulate}
          </Button>
          {error && <p role="alert" className="text-xs text-destructive sm:col-span-2">{error}</p>}
          {simulation && <div className="sm:col-span-2"><SimulationComparison response={simulation} /></div>}
        </form>
      )}
    </section>
  )
}
