"use client"

import { Badge } from "@/components/ui/badge"
import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import { useSimulationCopy } from "@/lib/simulationI18n"
import type { Route, RouteSimulationResponse } from "@/lib/routes"

function formatTimestamp(value: string | null, locale: string) {
  if (!value) return "--"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tokyo" }).format(date)
}

function RouteMetrics({ route, title, locale }: { route: Route; title: string; locale: string }) {
  const labels = useSimulationCopy(locale as Parameters<typeof useSimulationCopy>[0])
  const routeCopy = useRouteCopy(locale as Parameters<typeof useRouteCopy>[0])
  const realtime = [...new Set(route.segments.map((segment) => segment.realtimeStatus.status))]
    .map((status) => routeCopy.statuses[status] || status)
    .join(", ") || routeCopy.unknown
  const metrics = [
    [labels.duration, route.duration === null ? routeCopy.unknown : `${route.duration} ${routeCopy.minuteShort}`],
    [labels.transfers, String(route.transfers)],
    [labels.walking, route.walkingDuration === null ? routeCopy.unknown : `${route.walkingDuration} ${routeCopy.minuteShort}`],
    [labels.realtimeStatus, realtime],
  ]

  return (
    <section className="space-y-2 border-t border-border/70 py-3 first:border-t-0">
      <h4 className="text-sm font-semibold">{title}</h4>
      <p className="text-xs text-muted-foreground">{route.departure.name} → {route.arrival.name}</p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {metrics.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function SimulationComparison({ response }: { response: RouteSimulationResponse }) {
  const { locale } = useI18n()
  const copy = useSimulationCopy(locale)
  const routeCopy = useRouteCopy(locale)
  const scenario = response.scenario
  const simulationLabel = scenario.disabledLines.length > 0
    ? copy.labelForScenario("line", scenario.disabledLines[0])
    : scenario.disabledStations.length > 0
      ? copy.labelForScenario("station", scenario.disabledStations[0])
      : scenario.constraints.missedSegmentIds.length > 0
        ? copy.labelForScenario("miss_train")
        : scenario.excludedModes.includes("bus")
          ? copy.labelForScenario("avoid_bus")
          : scenario.constraints.minimizeWalking
            ? copy.labelForScenario("minimize_walking")
            : response.label

  return (
    <section className="space-y-2 border-y border-amber-500/40 bg-amber-500/5 px-3 py-3" aria-label={copy.title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">{copy.title}</h3>
        <Badge variant="outline" className="border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">{simulationLabel}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">{copy.realtimeUnchanged}</p>
      {response.affectedModes.length > 0 && (
        <p className="text-xs"><span className="font-semibold">{copy.affectedModes}:</span> {response.affectedModes.map((mode) => routeCopy.modes[mode]).join(", ")}</p>
      )}
      {response.status === "base_route_unavailable" ? (
        <p className="text-sm text-muted-foreground">{copy.baseUnavailable}</p>
      ) : (
        <>
          {response.currentRoute && <RouteMetrics route={response.currentRoute} title={copy.currentRoute} locale={locale} />}
          {response.alternatives.length === 0 ? (
            <p className="text-sm text-muted-foreground">{copy.noAlternatives}</p>
          ) : (
            <div className="divide-y divide-border/70">
              {response.alternatives.map((route, index) => (
                <RouteMetrics key={route.id} route={route} title={`${copy.simulatedAlternative} ${index + 1}`} locale={locale} />
              ))}
            </div>
          )}
        </>
      )}
      <p className="text-[11px] text-muted-foreground">{copy.simulationTimestamp}: {formatTimestamp(response.scenario.timestamp, locale)} · {copy.dataTimestamp}: {formatTimestamp(response.dataTimestamp, locale)}</p>
      {response.unavailableModes.length > 0 && (
        <p className="text-[11px] text-muted-foreground">{routeCopy.unsupported} {response.unavailableModes.map((mode) => routeCopy.modes[mode as keyof typeof routeCopy.modes] || mode).join(", ")}.</p>
      )}
    </section>
  )
}
