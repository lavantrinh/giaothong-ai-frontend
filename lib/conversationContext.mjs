function normalize(value) {
  return String(value || "").normalize("NFKC").toLowerCase().normalize("NFD").replace(/\p{Mark}/gu, "").replaceAll("đ", "d")
}

export function savedPlaceTypeForMessage(message) {
  const text = normalize(message)
  if (/\bwork\b|\boffice\b|会社|職場|通勤|commut|di lam|noi lam viec|직장|회사|trabalho|travail/.test(text)) return "work"
  if (/\bschool\b|学校|通学|truong hoc|학교|escola|ecole/.test(text)) return "school"
  if (/\bhospital\b|病院|benh vien|병원|hospital|hopital/.test(text)) return "hospital"
  if (/\bhome\b|自宅|家へ|ve nha|집|casa|domicile/.test(text)) return "home"
  return null
}

export function selectRequiredSavedPlaces(message, places) {
  const text = normalize(message)
  if (!/route|commut|travel|go to|from home|to work|to office|to school|to hospital|to home|通勤|通学|への|自宅から|di lam|di den|duong di|출근|경로|caminho|trajet|itineraire/.test(text)) return []
  const type = savedPlaceTypeForMessage(message)
  if (!type || !Array.isArray(places)) return []
  const destination = places.find((place) => place.type === type)
  const home = type === "home" ? null : places.find((place) => place.type === "home")
  return [home, destination].filter(Boolean)
}

export function selectContextRoute(context) {
  if (!context?.selectedRouteId || !Array.isArray(context.routeAlternatives)) return null
  return context.routeAlternatives.find((route) => route.id === context.selectedRouteId) || null
}

export function mergeConversationIntent(intent, context, message = "") {
  if (!context?.origin || !context?.destination || !selectContextRoute(context)) return intent
  const followup = /avoid|instead|same route|that route|less walking|階段|避け|同じ経路/.test(normalize(message))
  const canReuse = followup || ["route_planning", "alternative_transportation", "departure_time", "arrival_time", "accessibility_requirements"].includes(intent.mode) || intent.accessibility !== null
  if (!canReuse) return intent
  const origin = intent.origin || context.origin
  const destination = intent.destination || context.destination
  return {
    ...intent,
    mode: followup || intent.mode === "general" ? "route_planning" : intent.mode,
    origin,
    destination,
    date: intent.date || context.requestedDate || context.date || null,
    departureTime: intent.departureTime || context.requestedTime || null,
    arrivalTime: intent.arrivalTime || context.latestArrival || null,
    accessibility: intent.accessibility || context.accessibilityPreferences || null,
    timeConstraints: { ...(context.earliestDeparture ? { earliestDeparture: context.earliestDeparture } : {}), ...(context.latestDeparture ? { latestDeparture: context.latestDeparture } : {}), ...(context.earliestArrival ? { earliestArrival: context.earliestArrival } : {}), ...(context.latestArrival ? { latestArrival: context.latestArrival } : {}), ...(intent.timeConstraints || {}) },
    missingFields: [!origin && "origin", !destination && "destination"].filter(Boolean),
  }
}

export function isRouteResponse(value) {
  return Boolean(value && Array.isArray(value.routes) && ["results", "partial", "no_routes", "needs_information"].includes(value.status)
    && value.routes.every((route) => route && typeof route.id === "string" && typeof route.departure?.name === "string" && typeof route.arrival?.name === "string" && Array.isArray(route.segments) && route.segments.length > 0 && route.segments.every((segment) => typeof segment.from?.name === "string" && typeof segment.to?.name === "string" && typeof segment.source === "string")))
}