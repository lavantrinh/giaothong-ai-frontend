import type { Locale, Messages } from "@/lib/i18n"
import { normalizeRealtimeRecord, statusLabels, validTimestamp } from "@/lib/transportStatus.mjs"

export type TrainStatus = {
  id: string
  line: string
  railwayId: string
  operator: string
  note: string
  statusLabel: string
  cause: string
  affectedRange: string
  stationFrom: string
  stationTo: string
  direction: string
  status: "normal" | "delayed" | "suspended" | "cancelled" | "unknown" | "stale"
  source: string
  sourceTimestamp: string | null
  retrievedAt: string | null
  freshness: string
  updatedAt: string
  sourceUpdatedAt: string | null
  validUntil: string
}

export type LocalizedText = string | Record<string, string> | null

export type TrainStatusMetadata = {
  railways?: Record<string, LocalizedText>
  operators?: Record<string, LocalizedText>
  stations?: Record<string, LocalizedText>
  directions?: Record<string, LocalizedText>
}

export type OdptTrainInformation = {
  "@id"?: string
  "owl:sameAs"?: string
  "dc:date"?: string
  "dct:valid"?: string
  "odpt:operator"?: string
  "odpt:railway"?: string
  "odpt:stationFrom"?: string
  "odpt:stationTo"?: string
  "odpt:timeOfOrigin"?: string
  "odpt:railDirection"?: string
  "odpt:trainInformationCause"?: LocalizedText
  "odpt:trainInformationRange"?: LocalizedText
  "odpt:trainInformationStatus"?: LocalizedText
  "odpt:trainInformationText"?: LocalizedText
  retrievedAt?: string
}

function localizedText(value: LocalizedText | undefined, locale: Locale) {
  if (typeof value === "string") return value
  const localeKeys: Record<Locale, string[]> = {
    vi: ["vi", "en", "ja"], en: ["en", "ja"], ja: ["ja", "en"],
    "zh-CN": ["zh-CN", "zh-Hans", "zh", "en", "ja"], ko: ["ko", "en", "ja"],
    "pt-BR": ["pt-BR", "pt", "en", "ja"], fr: ["fr", "en", "ja"],
  }
  return localeKeys[locale].map((key) => value?.[key]).find(Boolean) || ""
}

function identifierLabel(identifier: string | undefined, fallback: string) {
  const value = identifier?.split(":").at(-1)
  return value?.replace(/[.-]/g, " ") || fallback
}

function metadataLabel(
  dictionary: Record<string, LocalizedText> | undefined,
  identifier: string | undefined,
  locale: Locale,
  fallback: string
) {
  if (!identifier) return fallback
  return localizedText(dictionary?.[identifier], locale) || identifierLabel(identifier, fallback)
}

function formatUpdatedAt(value: string | undefined, locale: Locale, t: Messages) {
  if (!value || !validTimestamp(value)) return statusLabels[locale].unknown

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return statusLabels[locale].unknown

  return t.atTime(new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  }).format(date))
}

function formatTime(value: string | undefined, locale: Locale) {
  if (!value) return ""

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""

  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  }).format(date)
}

export function normalizeTrainInformation(
  payload: unknown,
  locale: Locale,
  t: Messages,
  metadata?: TrainStatusMetadata
): TrainStatus[] {
  if (!Array.isArray(payload)) return []

  return (payload as OdptTrainInformation[]).map((item, index) => {
    const statusText = localizedText(item["odpt:trainInformationStatus"], locale)
    const detailText = localizedText(item["odpt:trainInformationText"], locale)
    const causeText = localizedText(item["odpt:trainInformationCause"], locale)
    const rangeText = localizedText(item["odpt:trainInformationRange"], locale)
    const realtime = normalizeRealtimeRecord(item)

    return {
      id: item["@id"] || item["owl:sameAs"] || item["odpt:railway"] || `odpt-${index}`,
      line: metadataLabel(metadata?.railways, item["odpt:railway"], locale, t.unknownLine),
      railwayId: item["odpt:railway"] || "",
      operator: metadataLabel(metadata?.operators, item["odpt:operator"], locale, t.unknownOperator),
      note: detailText || statusText || t.noDetails,
      statusLabel: statusLabels[locale][realtime.status as TrainStatus["status"]],
      cause: causeText,
      affectedRange: rangeText,
      stationFrom: metadataLabel(metadata?.stations, item["odpt:stationFrom"], locale, ""),
      stationTo: metadataLabel(metadata?.stations, item["odpt:stationTo"], locale, ""),
      direction: metadataLabel(metadata?.directions, item["odpt:railDirection"], locale, ""),
      ...realtime,
      status: realtime.status as TrainStatus["status"],
      updatedAt: formatUpdatedAt(item["dc:date"], locale, t),
      sourceUpdatedAt: realtime.sourceTimestamp,
      validUntil: formatTime(item["dct:valid"], locale),
    }
  })
}