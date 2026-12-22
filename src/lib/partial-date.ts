// Shared by client and server. A birth date may be known only in part:
// "yyyy", "mm/yyyy" or "dd/mm/yyyy". The value is stored exactly as entered
// (day and month zero-padded), never completed with a default day or month.

export const PARTIAL_DATE_MIN_YEAR = 1900

export const PARTIAL_DATE_FORMAT_ERROR =
  "Ngày, tháng, năm sinh phải có dạng yyyy, mm/yyyy hoặc dd/mm/yyyy"
export const PARTIAL_DATE_REQUIRED_ERROR = "Vui lòng nhập ngày, tháng, năm sinh"

export type PartialDate = {
  year: number
  /** 1-12, undefined when only the year is known. */
  month?: number
  /** 1-31, only together with a month. */
  day?: number
}

export type PartialDateResult =
  | { ok: true; value: string; parts: PartialDate }
  | { ok: false; error: string }

const pad = (n: number) => String(n).padStart(2, "0")

/** Today in Vietnam, so the server (UTC) and the browser agree. */
function today(): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value)
  return { year: get("year"), month: get("month"), day: get("day") }
}

const daysInMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate()

/** Validate text typed by a user or read from Excel. */
export function parsePartialDate(input: unknown): PartialDateResult {
  const text = typeof input === "string" ? input.trim() : ""
  if (!text) return { ok: false, error: PARTIAL_DATE_REQUIRED_ERROR }

  const match =
    /^(\d{4})$/.exec(text) ??
    /^(\d{1,2})\/(\d{4})$/.exec(text) ??
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
  if (!match) return { ok: false, error: PARTIAL_DATE_FORMAT_ERROR }

  const numbers = match.slice(1).map(Number)
  const year = numbers[numbers.length - 1]
  const month = numbers.length >= 2 ? numbers[numbers.length - 2] : undefined
  const day = numbers.length === 3 ? numbers[0] : undefined

  if (year < PARTIAL_DATE_MIN_YEAR) {
    return {
      ok: false,
      error: `Năm sinh phải từ ${PARTIAL_DATE_MIN_YEAR} trở đi`,
    }
  }
  if (month !== undefined && (month < 1 || month > 12)) {
    return { ok: false, error: "Tháng sinh phải từ 01 đến 12" }
  }
  if (day !== undefined && month !== undefined) {
    const max = daysInMonth(year, month)
    if (day < 1 || day > max) {
      return {
        ok: false,
        error: `Tháng ${pad(month)}/${year} không có ngày ${pad(day)} (chỉ có ${max} ngày)`,
      }
    }
  }

  const now = today()
  const key = year * 10000 + (month ?? 0) * 100 + (day ?? 0)
  // Compare only down to the precision entered.
  const limit =
    day !== undefined
      ? now.year * 10000 + now.month * 100 + now.day
      : month !== undefined
        ? now.year * 10000 + now.month * 100
        : now.year * 10000
  if (key > limit) {
    return { ok: false, error: "Ngày, tháng, năm sinh không được ở tương lai" }
  }

  const value =
    day !== undefined && month !== undefined
      ? `${pad(day)}/${pad(month)}/${year}`
      : month !== undefined
        ? `${pad(month)}/${year}`
        : String(year)
  return { ok: true, value, parts: { year, month, day } }
}

/**
 * Chronological sort key: 19900000 (1990), 19900500 (05/1990),
 * 19900512 (12/05/1990). Unknown or invalid text sorts first (0).
 * A legacy numeric year is accepted too.
 */
export function partialDateSortKey(value: unknown): number {
  const text = typeof value === "number" ? String(value) : String(value ?? "")
  const result = parsePartialDate(text)
  if (!result.ok) {
    // Still order text that is well formed but, say, in the future.
    const match = /(\d{4})$/.exec(text.trim())
    return match ? Number(match[1]) * 10000 : 0
  }
  const { year, month = 0, day = 0 } = result.parts
  return year * 10000 + month * 100 + day
}

/** A stored value of the old numeric field ("year of birth") as text. */
export function legacyYearToText(value: unknown): unknown {
  return typeof value === "number" && Number.isInteger(value)
    ? String(value)
    : value
}
