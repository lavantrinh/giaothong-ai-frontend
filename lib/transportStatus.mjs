export const freshnessPolicy = Object.freeze({ freshMs: 5 * 60 * 1000, expiredMs: 30 * 60 * 1000 })
export const transportStatuses = ["normal", "delayed", "suspended", "cancelled", "unknown", "stale"]

export const statusLabels = {
  vi: { normal: "Bình thường", delayed: "Chậm trễ", suspended: "Tạm dừng", cancelled: "Đã hủy", unknown: "Chưa có dữ liệu", stale: "Dữ liệu đã cũ", estimated: "Vị trí ước tính từ ga", source: "Nguồn" },
  en: { normal: "Normal", delayed: "Delayed", suspended: "Suspended", cancelled: "Cancelled", unknown: "Unknown", stale: "Stale data", estimated: "Station-derived estimated position", source: "Source" },
  ja: { normal: "平常運転", delayed: "遅延", suspended: "運転見合わせ", cancelled: "運休", unknown: "不明", stale: "古いデータ", estimated: "駅情報から推定した位置", source: "情報源" },
  "zh-CN": { normal: "正常", delayed: "延误", suspended: "暂停运行", cancelled: "已取消", unknown: "未知", stale: "数据已过期", estimated: "根据车站推算的位置", source: "来源" },
  ko: { normal: "정상", delayed: "지연", suspended: "운행 중단", cancelled: "취소", unknown: "알 수 없음", stale: "오래된 데이터", estimated: "역 정보를 기반으로 추정한 위치", source: "출처" },
  "pt-BR": { normal: "Normal", delayed: "Atrasado", suspended: "Suspenso", cancelled: "Cancelado", unknown: "Desconhecido", stale: "Dados desatualizados", estimated: "Posição estimada a partir das estações", source: "Fonte" },
  fr: { normal: "Normal", delayed: "Retardé", suspended: "Suspendu", cancelled: "Annulé", unknown: "Inconnu", stale: "Données anciennes", estimated: "Position estimée à partir des gares", source: "Source" },
}

export function validTimestamp(value) {
  return typeof value === "string" && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)) ? value : null
}

export function sourceFreshness(sourceTimestamp, { now = Date.now(), validUntil = "", freshMs = freshnessPolicy.freshMs, expiredMs = freshnessPolicy.expiredMs } = {}) {
  const timestamp = validTimestamp(sourceTimestamp)
  if (!timestamp) return "unknown"
  const age = now - Date.parse(timestamp)
  if (age < -60_000) return "unknown"
  const expiry = validTimestamp(validUntil)
  if ((expiry && Date.parse(expiry) < now) || age > expiredMs) return "expired"
  return age > freshMs ? "stale" : "fresh"
}

export function classifyReportedStatus(value) {
  const text = String(value || "").normalize("NFKC").toLowerCase().trim()
  if (!text) return "unknown"
  if (/suspend|見合わせ|見合せ|運行停止/.test(text)) return "suspended"
  if (/cancel|運休|取り止め/.test(text)) return "cancelled"
  if (/delay|late|遅延|遅れ/.test(text)) return "delayed"
  if (/^(?:normal|on.?time|service on schedule|scheduled|available)$|平常運転|通常運転|正常運行|定刻/.test(text)) return text === "scheduled" || text === "available" ? "unknown" : "normal"
  return "unknown"
}

export function normalizeRealtimeRecord(record, now = Date.now()) {
  const texts = (value) => typeof value === "string" ? [value] : Object.values(value || {})
  const explicitStatus = texts(record?.["odpt:trainInformationStatus"]).join(" ")
  const details = texts(record?.["odpt:trainInformationText"]).filter((text) => typeof text === "string" && text.trim()).map((text) => text.normalize("NFKC").trim())
  const sourceTimestamp = validTimestamp(record?.["dc:date"] || record?.sourceTimestamp)
  const freshness = sourceFreshness(sourceTimestamp, { now, validUntil: record?.["dct:valid"] })
  const explicit = classifyReportedStatus(explicitStatus)
  const exactStatus = /^(?:normal|on.?time|service on schedule|delayed|suspended|cancelled|canceled|平常運転|遅延|運転見合わせ|運休)$/i
  const detailStatuses = details.map((detail) => exactStatus.test(detail) ? classifyReportedStatus(detail) : "unknown")
  const detailStatus = detailStatuses.length && detailStatuses.every((status) => status !== "unknown" && status === detailStatuses[0]) ? detailStatuses[0] : "unknown"
  const reportedStatus = explicit !== "unknown" ? explicit : detailStatus
  return {
    source: "ODPT",
    sourceTimestamp,
    retrievedAt: validTimestamp(record?.retrievedAt),
    freshness,
    reportedStatus,
    status: freshness === "stale" || freshness === "expired" ? "stale" : freshness === "unknown" ? "unknown" : reportedStatus,
  }
}