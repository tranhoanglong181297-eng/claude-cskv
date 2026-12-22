// SERVER ONLY — Excel column for a date known in part: yyyy, mm/yyyy or
// dd/mm/yyyy. The template column is Text, but people still type dates that
// Excel turns into real dates or numbers, so every kind of cell is read.
import type ExcelJS from "exceljs"

import { parsePartialDate } from "@/lib/partial-date"

import { cellText, type SheetColumn } from "./sheet"

const pad = (n: number) => String(n).padStart(2, "0")

/** Which parts a date number format shows: "mm/yyyy" has month and year. */
function formatParts(numFmt: string | undefined) {
  const format = (numFmt ?? "")
    .toLowerCase()
    // Quoted text, [colors], [$-409] locale codes and escaped characters.
    .replace(/"[^"]*"|\[[^\]]*\]|\\./g, "")
  return {
    year: format.includes("y"),
    month: format.includes("m"),
    day: format.includes("d"),
  }
}

/** The text a person would have typed into the cell. */
export function partialDateCellText(cell: ExcelJS.Cell): string {
  const value = cell.value
  if (value instanceof Date) {
    const year = value.getUTCFullYear()
    const month = pad(value.getUTCMonth() + 1)
    const day = pad(value.getUTCDate())
    const shown = formatParts(cell.numFmt)
    // Keep the precision the cell displays; never invent a day or month.
    if (shown.year && !shown.month && !shown.day) return String(year)
    if (shown.year && shown.month && !shown.day) return `${month}/${year}`
    return `${day}/${month}/${year}`
  }
  // 1990 typed into a General cell.
  if (typeof value === "number") return String(value)
  // "05-1990", "12.05.1990" and "12 / 05 / 1990" are read like the slash form.
  return cellText(value).replace(/\s*[-./]\s*/g, "/")
}

export function partialDateColumn<T>(
  key: keyof T & string,
  header: string,
  extra: Partial<SheetColumn<T>> = {}
): SheetColumn<T> {
  return {
    key,
    header,
    required: true,
    width: 24,
    // Text format, so that Excel does not turn 05/1990 into a date.
    asText: true,
    value: (record) => String(record[key] ?? ""),
    readCell: partialDateCellText,
    parse: (text) => {
      if (!text) return undefined
      const result = parsePartialDate(text)
      if (!result.ok) throw new Error(
          result.error.startsWith(header) ? result.error : `${header}: ${result.error}`
        )
      return result.value
    },
    ...extra,
  }
}
