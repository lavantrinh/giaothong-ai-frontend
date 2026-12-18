export type MobilityIntentMode =
  | "route_planning"
  | "departure_time"
  | "arrival_time"
  | "railway_status"
  | "bus_information"
  | "flight_information"
  | "ferry_information"
  | "bike_sharing"
  | "transportation_disruption"
  | "alternative_transportation"
  | "accessibility_requirements"
  | "saved_places"
  | "tourist_transportation"
  | "transportation_explanation"
  | "demand_transport"
  | "general"

export type MobilityTransportMode = "rail" | "bus" | "demand_transport" | "flight" | "ferry" | "bike_share"

export type AccessibilityPreferences = {
  wheelchair: boolean
  stroller: boolean
  elderlyTraveler: boolean
  minimizeWalking: boolean
  avoidStairs: boolean
  preferElevators: boolean
  preferEscalators: boolean
  luggage: boolean
}

export interface MobilityIntent {
  mode: MobilityIntentMode
  origin: string | null
  destination: string | null
  departureTime: string | null
  arrivalTime: string | null
  date: string | null
  preferences: {
    minimizeWalking: boolean
    preferredModes: MobilityTransportMode[]
    excludedModes?: MobilityTransportMode[]
    touristFriendly: boolean
  }
  accessibility: AccessibilityPreferences | null
  timeConstraints?: { earliestDeparture?: string; latestDeparture?: string; earliestArrival?: string; latestArrival?: string }
  savedPlaceType?: "work" | "school" | "hospital" | "home"
  touristAttractions?: string[]
  touristReturnTo?: string | null
  missingFields: Array<"origin" | "destination">
}

export interface MobilityChatResponse {
  reply: string
  intent?: MobilityIntent
}