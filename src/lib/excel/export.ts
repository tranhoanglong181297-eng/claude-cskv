// SERVER ONLY — the parts of "Xuất dữ liệu" shared by every export route.
import { z } from "zod"

import type { SheetColumn } from "./sheet"

/** Which records, and which columns in which order. */
export const exportSchema = z.object({
  ids: z.array(z.string()).min(1, "Chưa chọn bản ghi nào").max(20000),
  fields: z.array(z.string()).min(1, "Chưa chọn trường nào").max(100),
})

export type ExportField = { key: string; label: string; group?: string }

/** The choices offered by the export dialog. */
export const exportFieldsOf = <T>(columns: SheetColumn<T>[]): ExportField[] =>
  columns.map(({ key, header, group }) => ({ key, label: header, group }))

/** The chosen columns in the requested order; null if a field is unknown. */
export function pickColumns<T>(
  columns: SheetColumn<T>[],
  fields: string[]
): SheetColumn<T>[] | null {
  const byKey = new Map(columns.map((column) => [column.key, column]))
  const picked: SheetColumn<T>[] = []
  for (const key of new Set(fields)) {
    const column = byKey.get(key)
    if (!column) return null
    picked.push(column)
  }
  return picked
}
