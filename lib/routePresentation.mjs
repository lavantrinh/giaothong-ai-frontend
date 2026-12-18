export function routePointName(point, locale) {
  return ["vi", "en", "pt-BR", "fr"].includes(locale) && point.nameEn ? point.nameEn : point.name
}

export function getRouteViewModel(route, labels, locale) {
  const formatDuration = (duration) => duration === null ? labels.unknown : `${duration} ${labels.minuteShort}`
  const formatTime = (value) => {
    if (!value) return labels.unknown
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tokyo" }).format(date)
  }
  const statusLabel = (status) => labels.statuses[String(status || "unknown").toLowerCase()] || status || labels.unknown

  return {
    title: `${routePointName(route.departure, locale)} → ${routePointName(route.arrival, locale)}`,
    facts: [
      { key: "duration", label: labels.duration, value: formatDuration(route.duration) },
      { key: "transfers", label: labels.transfers, value: String(route.transfers) },
      { key: "walking", label: labels.walking, value: formatDuration(route.walkingDuration) },
      {
        key: "cost",
        label: labels.cost,
        value: route.estimatedCost
          ? new Intl.NumberFormat(locale, { style: "currency", currency: route.estimatedCost.currency }).format(route.estimatedCost.amount)
          : labels.unknown,
      },
    ],
    reliability: statusLabel(route.reliability.status),
    segments: route.segments.map((segment) => ({
      id: segment.id,
      mode: labels.modes[segment.mode] || segment.mode,
      routeName: (locale === "ja" || locale === "zh-CN") && segment.routeNameJa ? segment.routeNameJa : segment.routeName,
      operator: segment.operator,
      from: routePointName(segment.from, locale),
      to: routePointName(segment.to, locale),
      departureTime: formatTime(segment.departureTime),
      arrivalTime: !segment.arrivalTime && segment.estimatedArrivalTime ? `~${formatTime(segment.estimatedArrivalTime)}` : formatTime(segment.arrivalTime),
      duration: formatDuration(segment.duration),
      status: statusLabel(segment.realtimeStatus.status),
      updatedAt: segment.realtimeStatus.updatedAt ? formatTime(segment.realtimeStatus.updatedAt) : null,
      delay: segment.realtimeStatus.delayMinutes,
      accessibility: segment.accessibility,
      source: segment.source,
      availableBikes: segment.realtimeStatus.availableBikes ?? null,
      availableDocks: segment.realtimeStatus.availableDocks ?? null,
    })),
  }
}
