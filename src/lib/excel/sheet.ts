// SERVER ONLY — reading and writing the .xlsx files of a record list.
import ExcelJS from "exceljs"
import type { z } from "zod"

import { KHU_PHO, khuPhoLabel, parseKhuPho } from "@/config/khu-pho"

export type SheetColumn<T> = {
  /** Property of the input record. */
  key: string
  header: string
  width?: number
  /** Heading of the field in the export dialog. */
  group?: string
  /** The import file must contain this column. */
  required?: boolean
  /**
   * Sub-section import only: a new record must have a value in this column,
   * but an empty cell on a row that updates an existing record keeps the
   * saved value. `standIn` is a valid value used only to run the schema on
   * such a row; it is never saved.
   */
  requiredOnCreate?: { standIn: unknown }
  /** Keep the cells as text (leading zeros of phone / CCCD numbers). */
  asText?: boolean
  /** Excel number format, e.g. "#,##0". */
  numFmt?: string
  /** Choices offered as a dropdown in the template. */
  options?: readonly { label: string }[]
  value: (record: T) => string | number
  /** Cell text to input value; throws an Error with a Vietnamese message.
   * Columns without it are export only. */
  parse?: (text: string) => unknown
  /** Cell to text, when the number format matters (dates). Default: cellText. */
  readCell?: (cell: ExcelJS.Cell) => string
}

/** Text of a cell, using the column's own reader when it has one. */
export const columnCellText = (
  column: { readCell?: (cell: ExcelJS.Cell) => string },
  cell: ExcelJS.Cell
) => (column.readCell ? column.readCell(cell) : cellText(cell.value))

/** "Họ và tên (*)" in a template header is the column "Họ và tên". */
export const headerKey = (text: string) =>
  normalizeText(text.replace(/\(\*\)\s*$/, ""))

/**
 * Several columns that together make up ONE property of the input record
 * (e.g. a category column with its date columns, one value per cell line).
 * The columns' own `parse` should return the cell text unchanged.
 */
export type CombinedColumns = {
  /** Property the result is saved under. */
  key: string
  /** Keys of every column that is merged (including `key`). */
  keys: string[]
  /** Cell texts by column key -> the property value; throws a Vietnamese Error. */
  build: (cells: Record<string, string>) => unknown
}

/**
 * Replace the merged columns of a parsed row by their one property.
 * Returns whether any of the merged cells had a value.
 */
export function mergeCombinedColumns(
  combined: CombinedColumns,
  candidate: Record<string, unknown>,
  problems: string[],
  failed: Set<string>
): boolean {
  const cells = Object.fromEntries(
    combined.keys.map((key) => [
      key,
      typeof candidate[key] === "string" ? (candidate[key] as string) : "",
    ])
  )
  const hasValue = Object.values(cells).some(Boolean)
  const parseFailed = combined.keys.some((key) => failed.has(key))
  for (const key of combined.keys) delete candidate[key]
  if (parseFailed) return hasValue
  try {
    candidate[combined.key] = hasValue ? combined.build(cells) : []
  } catch (error) {
    problems.push((error as Error).message)
    failed.add(combined.key)
  }
  return hasValue
}

export type SheetSpec<T, TInput> = {
  sheetName: string
  /** Without extension. */
  fileName: string
  columns: SheetColumn<T>[]
  schema: z.ZodType<TInput>
  /** Two records with the same key are the same thing; null = never. */
  duplicateKey: (record: T | TInput) => string | null
  /** Names the repeated thing in the duplicate errors of the import. */
  duplicateName?: (record: TInput) => string
  /** Columns merged into one property when a row is read. */
  combined?: CombinedColumns
  /** Leave export-only columns out of the import template. */
  templateInputOnly?: boolean
  /** Imported rows may update existing records, after confirmation. Without
   * this an existing record is an error. */
  replace?: {
    /** Add server-set values before saving. */
    prepare: (input: TInput) => object
    /** Question shown before the listed rows replace existing records. */
    message: (inputs: TInput[]) => string
  }
}

export type ParsedRow<TInput> = { row: number; data: TInput }

export const normalizeText = (text: string) =>
  text.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi")

// ---------- column helpers ----------

/** Set the export dialog heading of each column, by key. */
export function withGroups<T>(
  columns: SheetColumn<T>[],
  groups: Record<string, string[]>
): SheetColumn<T>[] {
  return columns.map((column) => ({
    ...column,
    group: Object.keys(groups).find((name) => groups[name].includes(column.key)),
  }))
}

export function textColumn<T>(
  key: keyof T & string,
  header: string,
  extra: Partial<SheetColumn<T>> = {}
): SheetColumn<T> {
  return {
    key,
    header,
    value: (record) => String(record[key] ?? ""),
    parse: (text) => text,
    ...extra,
  }
}

export function numberColumn<T>(
  key: keyof T & string,
  header: string
): SheetColumn<T> {
  return {
    key,
    header,
    required: true,
    value: (record) => Number(record[key]),
    parse: (text) => {
      if (!text) return undefined
      const number = Number(text)
      if (!Number.isFinite(number)) {
        throw new Error(`${header} "${text}" không phải là số`)
      }
      return number
    },
  }
}

export function optionColumn<T>(
  key: keyof T & string,
  header: string,
  options: readonly { value: string; label: string }[],
  { emptyValue, required = true }: { emptyValue?: ""; required?: boolean } = {}
): SheetColumn<T> {
  return {
    key,
    header,
    required,
    options,
    value: (record) =>
      options.find((option) => option.value === record[key])?.label ?? "",
    parse: (text) => {
      if (!text) return emptyValue
      const wanted = normalizeText(text)
      const match = options.find(
        (option) =>
          normalizeText(option.label) === wanted || option.value === wanted
      )
      if (!match) throw new Error(`${header} "${text}" không hợp lệ`)
      return match.value
    },
  }
}

export function khuPhoSheetColumn<
  T extends { khuPho: string },
>(): SheetColumn<T> {
  return {
    key: "khuPho",
    header: "Khu phố",
    width: 16,
    required: true,
    options: KHU_PHO,
    value: (record) => khuPhoLabel(record.khuPho),
    parse: (text) => {
      if (!text) return undefined
      const value = parseKhuPho(text)
      if (!value) throw new Error(`Khu phố "${text}" không có trong danh sách`)
      return value
    },
  }
}

// ---------- writing ----------

/** Hidden sheet with the choices that do not fit an inline list. */
const LIST_SHEET = "DanhMuc"

/** Records to an .xlsx file; no records = an empty template. */
export async function buildWorkbook<T, TInput>(
  spec: SheetSpec<T, TInput>,
  records: T[],
  {
    templateRows = 0,
    numbered = false,
  }: {
    templateRows?: number
    /** Start with an STT column; the import ignores it. */
    numbered?: boolean
  } = {}
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(spec.sheetName, {
    views: [{ state: "frozen", ySplit: 1 }],
  })
  const offset = numbered ? 1 : 0
  sheet.columns = [
    ...(numbered ? [{ header: "STT", width: 8 }] : []),
    ...spec.columns.map((column) => ({
      header: column.header,
      width: column.width ?? 20,
      style: column.asText
        ? { numFmt: "@" }
        : column.numFmt
          ? { numFmt: column.numFmt }
          : {},
    })),
  ]
  sheet.getRow(1).font = { bold: true }
  records.forEach((record, index) => {
    sheet.addRow([
      ...(numbered ? [index + 1] : []),
      ...spec.columns.map((column) => column.value(record)),
    ])
  })

  // Reading only looks at the first sheet, so the lists do not disturb it.
  let listSheet: ExcelJS.Worksheet | undefined
  const listFormula = (labels: string[]) => {
    const inline = labels.join(",")
    // Excel splits an inline list at commas and limits it to 255 characters.
    if (inline.length <= 255 && !labels.some((label) => label.includes(","))) {
      return `"${inline}"`
    }
    listSheet ??= workbook.addWorksheet(LIST_SHEET, { state: "veryHidden" })
    const column = listSheet.getColumn(listSheet.columnCount + 1)
    column.values = labels
    return `${LIST_SHEET}!$${column.letter}$1:$${column.letter}$${labels.length}`
  }

  spec.columns.forEach((column, index) => {
    if (!column.options || templateRows === 0) return
    const formula = listFormula(column.options.map((option) => option.label))
    for (let row = 2; row <= templateRows + 1; row++) {
      sheet.getCell(row, offset + index + 1).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: [formula],
        // Other text is allowed here; the import checks it (former names).
        showErrorMessage: false,
      }
    }
  })

  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>
}

// ---------- reading ----------

const pad = (number: number) => String(number).padStart(2, "0")

export function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return ""
  if (value instanceof Date) {
    return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`
  }
  if (typeof value === "object") {
    if ("richText" in value) {
      return value.richText.map((part) => part.text).join("").trim()
    }
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue)
    if ("text" in value) return cellText(value.text as ExcelJS.CellValue)
    return ""
  }
  return String(value).trim()
}

export type ReadResult<TInput> =
  | { rows: ParsedRow<TInput>[]; errors: string[] }
  | { fileError: string }

/** Read and validate every data row of the first worksheet. */
export async function readWorkbook<T, TInput>(
  spec: SheetSpec<T, TInput>,
  file: ArrayBuffer,
  maxRows: number
): Promise<ReadResult<TInput>> {
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(file)
  } catch {
    return { fileError: "Tệp không phải Excel (.xlsx) hợp lệ" }
  }
  const sheet = workbook.worksheets[0]
  if (!sheet) return { fileError: "Tệp không có trang tính nào" }

  const positions = new Map<string, number>()
  sheet.getRow(1).eachCell((cell, index) => {
    positions.set(headerKey(cellText(cell.value)), index)
  })
  const columns = spec.columns.flatMap((column) => {
    const index = positions.get(normalizeText(column.header))
    return column.parse && index ? [{ column, index }] : []
  })
  const missing = spec.columns.filter(
    (column) =>
      column.required && !positions.has(normalizeText(column.header))
  )
  if (missing.length > 0) {
    return {
      fileError: `Tệp thiếu cột: ${missing.map((c) => c.header).join(", ")}`,
    }
  }

  const rows: ParsedRow<TInput>[] = []
  const errors: string[] = []
  let count = 0
  for (let number = 2; number <= sheet.rowCount; number++) {
    const row = sheet.getRow(number)
    const cells = columns.map(({ column, index }) => ({
      column,
      text: columnCellText(column, row.getCell(index)),
    }))
    if (cells.every((cell) => !cell.text)) continue
    if (++count > maxRows) {
      return { fileError: `Mỗi lần chỉ nhập tối đa ${maxRows} dòng` }
    }

    const candidate: Record<string, unknown> = {}
    const problems: string[] = []
    const failed = new Set<string>()
    for (const { column, text } of cells) {
      try {
        candidate[column.key] = column.parse!(text)
      } catch (error) {
        problems.push((error as Error).message)
        failed.add(column.key)
      }
    }

    if (spec.combined) {
      mergeCombinedColumns(spec.combined, candidate, problems, failed)
    }

    const parsed = spec.schema.safeParse(candidate)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0])
        if (failed.has(key)) continue
        failed.add(key)
        const header = spec.columns.find((c) => c.key === key)?.header
        problems.push(header ? `${header}: ${issue.message}` : issue.message)
      }
    }

    if (problems.length > 0 || !parsed.success) {
      errors.push(`Dòng ${number}: ${problems.join("; ")}`)
    } else {
      rows.push({ row: number, data: parsed.data })
    }
  }

  return { rows, errors }
}
