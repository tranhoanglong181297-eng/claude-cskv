/** Vietnamese phone numbers are stored as text in the form 0xxxxxxxxx. */

export const PHONE_FORMAT_HINT = "10 chữ số, bắt đầu bằng số 0"

/** Characters people type between digits: spaces, dots, dashes, brackets. */
const SEPARATORS = /[\s.\-()]/g

/**
 * "0912 345 678", "0912.345.678", "+84 912 345 678" and "84912345678" all
 * become "0912345678". Returns null when the text is not a 10-digit number.
 */
export function normalizePhone(input: string): string | null {
  let text = input.trim().replace(SEPARATORS, "")
  if (text.startsWith("+84")) text = `0${text.slice(3).replace(/^0/, "")}`
  else if (/^84\d{9}$/.test(text)) text = `0${text.slice(2)}`
  return /^0[1-9]\d{8}$/.test(text) ? text : null
}

/**
 * The digits to look for when a search text looks like (a part of) a phone
 * number, or null when it does not. At least 3 digits, so short numbers in
 * a name search do not match every record.
 */
export function phoneSearchDigits(query: string): string | null {
  let text = query.trim().replace(SEPARATORS, "")
  if (text.startsWith("+84")) text = `0${text.slice(3)}`
  return /^\d{3,}$/.test(text) ? text : null
}

export type PhoneEntry = { so: string; ghiChu: string }

/** The phone numbers of a record; records saved before the field have none. */
export function phoneEntriesOf(record: { soDienThoai?: unknown }): PhoneEntry[] {
  if (!Array.isArray(record.soDienThoai)) return []
  return record.soDienThoai.flatMap((item): PhoneEntry[] => {
    if (!item || typeof item !== "object") return []
    const { so, ghiChu } = item as Record<string, unknown>
    if (typeof so !== "string" || !so) return []
    return [{ so, ghiChu: typeof ghiChu === "string" ? ghiChu : "" }]
  })
}

/** "0912345678 (bản thân)" — the note is left out when empty. */
export const formatPhone = (entry: PhoneEntry) =>
  entry.ghiChu ? `${entry.so} (${entry.ghiChu})` : entry.so
