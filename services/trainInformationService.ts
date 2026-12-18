import type { Locale } from "@/lib/i18n"
import type { OdptTrainInformation, TrainStatus, TrainStatusMetadata } from "@/lib/transit"

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"

export async function fetchTrainInformation(signal?: AbortSignal) {
  const response = await fetch(`${BACKEND_URL}/api/train-information`, {
    cache: "no-store",
    signal,
  })

  if (!response.ok) {
    throw new Error(`Train information request failed (${response.status})`)
  }

  const payload: unknown = await response.json()

  if (!Array.isArray(payload)) {
    throw new Error("Invalid train information response")
  }

  return payload as OdptTrainInformation[]
}

export async function translateTrainStatuses(statuses: TrainStatus[], locale: Locale, signal?: AbortSignal) {
  if (locale === "ja" || statuses.length === 0) return statuses

  const response = await fetch(`${BACKEND_URL}/api/train-status-translations`, {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ statuses, locale }),
    signal,
  })

  if (!response.ok) {
    throw new Error(`Train status translation request failed (${response.status})`)
  }

  const payload: unknown = await response.json()

  if (
    !payload ||
    typeof payload !== "object" ||
    !("statuses" in payload) ||
    !Array.isArray(payload.statuses)
  ) {
    throw new Error("Invalid train status translation response")
  }

  return payload.statuses as TrainStatus[]
}

function uniqueValues(values: Array<string | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}

export async function fetchTrainStatusMetadata(payload: OdptTrainInformation[], signal?: AbortSignal) {
  const response = await fetch(`${BACKEND_URL}/api/train-status-metadata`, {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      railwayIds: uniqueValues(payload.map((item) => item["odpt:railway"])),
      operatorIds: uniqueValues(payload.map((item) => item["odpt:operator"])),
      stationIds: uniqueValues([
        ...payload.map((item) => item["odpt:stationFrom"]),
        ...payload.map((item) => item["odpt:stationTo"]),
      ]),
      directionIds: uniqueValues(payload.map((item) => item["odpt:railDirection"])),
    }),
    signal,
  })

  if (!response.ok) {
    throw new Error(`Train status metadata request failed (${response.status})`)
  }

  return (await response.json()) as TrainStatusMetadata
}