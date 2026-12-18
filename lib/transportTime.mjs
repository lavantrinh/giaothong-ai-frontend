export function isValidServiceDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function tokyoDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function addServiceDays(date, days) {
  if (!isValidServiceDate(date)) return null
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

// ODPT timetables and user-entered times are HH:MM wall clocks, so 00:00–02:59 is the late-night end of
// the service day (24:00–26:59). GTFS stop times are HH:MM:SS and already write that period as 24:00:00+,
// so a GTFS 00:00:00 is the start of the service day.
function wrapsPastMidnight(seconds, hour) {
  return seconds === undefined && hour < 3
}

export function serviceInstant(value, date) {
  if (typeof value !== "string") return null
  const clock = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (clock) {
    if (!isValidServiceDate(date)) return null
    const hour = Number(clock[1]), minute = Number(clock[2]), second = Number(clock[3] || 0)
    if (hour > 47 || minute > 59 || second > 59) return null
    const serviceHour = wrapsPastMidnight(clock[3], hour) ? hour + 24 : hour
    return Date.parse(`${date}T00:00:00+09:00`) + (serviceHour * 3600 + minute * 60 + second) * 1000
  }
  if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !isValidServiceDate(value.slice(0, 10))) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

// Minutes since the start of the service day, with the same midnight convention as serviceInstant.
export function serviceClockMinutes(value) {
  const match = /^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/.exec(typeof value === "string" ? value : "")
  if (!match) return null
  const hour = Number(match[1])
  return (wrapsPastMidnight(match[3], hour) ? hour + 24 : hour) * 60 + Number(match[2])
}

export function isChronologicallyValidConnection(first, second, { serviceDate = "", minimumTransferMinutes = 0, walkingTransferMinutes = 0 } = {}) {
  if (!first || !second || !Number.isFinite(minimumTransferMinutes) || minimumTransferMinutes < 0 || !Number.isFinite(walkingTransferMinutes) || walkingTransferMinutes < 0) return false
  const arrivalPoint = first.to || first.arrival
  const departurePoint = second.from || second.departure
  if (!arrivalPoint || !departurePoint) return false
  const compatible = arrivalPoint.id && departurePoint.id
    ? arrivalPoint.id === departurePoint.id
    : Boolean(arrivalPoint.name && departurePoint.name && arrivalPoint.name.normalize("NFKC") === departurePoint.name.normalize("NFKC"))
  if (!compatible) return false
  if (first.platform && second.platform && first.platform !== second.platform && walkingTransferMinutes <= 0) return false
  const arrival = serviceInstant(first.arrivalTime, first.serviceDate || serviceDate)
  const departure = serviceInstant(second.departureTime, second.serviceDate || serviceDate)
  return arrival !== null && departure !== null && departure - arrival >= (minimumTransferMinutes + walkingTransferMinutes) * 60000
}

export function serviceCalendarActive(calendar, exceptions, date) {
  if (!isValidServiceDate(date)) return null
  const compact = date.replaceAll("-", "")
  const exception = (exceptions || []).find((item) => item.date === compact || item.date === date)
  if (exception) return exception.exception_type === "1" || exception.operates === true ? true : exception.exception_type === "2" || exception.operates === false ? false : null
  if (!calendar) return null
  const start = String(calendar.start_date || calendar.validFrom || "").replaceAll("-", "")
  const end = String(calendar.end_date || calendar.validUntil || "").replaceAll("-", "")
  if (!/^\d{8}$/.test(start) || !/^\d{8}$/.test(end)) return null
  const expand = (value) => `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
  if (!isValidServiceDate(expand(start)) || !isValidServiceDate(expand(end)) || start > end) return null
  if (compact < start || compact > end) return false
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", weekday: "long" }).format(new Date(`${date}T12:00:00+09:00`)).toLowerCase()
  const value = calendar[weekday]
  return value === "1" || value === 1 ? true : value === "0" || value === 0 ? false : null
}

const holidayYears = { first: 2022, last: 2050 }
const holidayCache = new Map()

function utcDay(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day))
}

function isoDay(date) {
  return date.toISOString().slice(0, 10)
}

function nthMonday(year, month, n) {
  const firstWeekday = utcDay(year, month, 1).getUTCDay()
  return 1 + ((8 - firstWeekday) % 7) + (n - 1) * 7
}

// Japanese national holidays (国民の祝日に関する法律) including substitute and citizens' holidays.
// Equinox days use the published approximation, which matches official dates within this range.
function japaneseHolidays(year) {
  if (holidayCache.has(year)) return holidayCache.get(year)
  const offset = year - 1980
  const vernal = Math.floor(20.8431 + 0.242194 * offset - Math.floor(offset / 4))
  const autumnal = Math.floor(23.2488 + 0.242194 * offset - Math.floor(offset / 4))
  const base = new Set([
    [1, 1], [1, nthMonday(year, 1, 2)], [2, 11], [2, 23], [3, vernal], [4, 29], [5, 3], [5, 4], [5, 5],
    [7, nthMonday(year, 7, 3)], [8, 11], [9, nthMonday(year, 9, 3)], [9, autumnal], [10, nthMonday(year, 10, 2)], [11, 3], [11, 23],
  ].map(([month, day]) => isoDay(utcDay(year, month, day))))
  const holidays = new Set(base)
  for (const day of base) {
    const between = new Date(`${day}T00:00:00Z`)
    between.setUTCDate(between.getUTCDate() + 1)
    const next = new Date(between)
    next.setUTCDate(next.getUTCDate() + 1)
    if (between.getUTCDay() !== 0 && !base.has(isoDay(between)) && base.has(isoDay(next))) holidays.add(isoDay(between))
  }
  for (const day of base) {
    const date = new Date(`${day}T00:00:00Z`)
    if (date.getUTCDay() !== 0) continue
    do date.setUTCDate(date.getUTCDate() + 1)
    while (holidays.has(isoDay(date)))
    holidays.add(isoDay(date))
  }
  holidayCache.set(year, holidays)
  return holidays
}

export function isJapaneseNationalHoliday(date) {
  if (!isValidServiceDate(date)) return null
  const year = Number(date.slice(0, 4))
  if (year < holidayYears.first || year > holidayYears.last) return null
  return japaneseHolidays(year).has(date)
}

// Operators publish special year-end/New Year timetables, so standard calendars are not inferred then.
function yearEndPeriod(date) {
  const monthDay = date.slice(5)
  return monthDay >= "12-30" || monthDay <= "01-03"
}

export function odptCalendarActive(calendarId, date) {
  if (typeof calendarId !== "string" || !isValidServiceDate(date) || yearEndPeriod(date)) return null
  const holiday = isJapaneseNationalHoliday(date)
  if (holiday === null) return null
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
  const calendar = calendarId.split(":").at(-1)
  if (calendar === "Weekday") return weekday >= 1 && weekday <= 5 && !holiday
  if (calendar === "SaturdayHoliday") return weekday === 0 || weekday === 6 || holiday
  if (calendar === "Saturday") return weekday === 6 && !holiday
  if (calendar === "Holiday") return weekday === 0 || holiday
  return null
}

export function odptCalendarForDate(date) {
  if (odptCalendarActive("odpt.Calendar:Weekday", date) === true) return "odpt.Calendar:Weekday"
  if (odptCalendarActive("odpt.Calendar:SaturdayHoliday", date) === true) return "odpt.Calendar:SaturdayHoliday"
  return null
}

export function matchesTimeConstraints(segment, constraints = {}) {
  const departure = serviceInstant(segment.departureTime, segment.serviceDate || constraints.requestedDate)
  const arrival = serviceInstant(segment.arrivalTime, segment.serviceDate || constraints.requestedDate)
  for (const [key, instant, direction] of [["earliestDeparture", departure, 1], ["latestDeparture", departure, -1], ["earliestArrival", arrival, 1], ["latestArrival", arrival, -1]]) {
    if (!constraints[key]) continue
    const bound = serviceInstant(constraints[key], constraints.requestedDate)
    if (instant === null || bound === null || (instant - bound) * direction < 0) return false
  }
  return true
}