// SERVER ONLY — one Excel file per sub-section (e.g. one type of đối tượng),
// with a partial import: valid rows are saved, invalid ones are reported.
import ExcelJS from "exceljs"

import {
  CREATE_MANY_LIMIT,
  type Actor,
  type BaseRecord,
  type Repository,
  type WritableData,
} from "@/lib/firebase/repository"

import {
  buildWorkbook,
  cellText,
  mergeCombinedColumns,
  type CombinedColumns,
  columnCellText,
  headerKey,
  type SheetColumn,
  type SheetSpec,
} from "./sheet"

export type SectionColumn<T> = SheetColumn<T> & {
  /** Text in the example row of the template. */
  sample?: string
  /** Explanation shown on the header cell of the template. */
  note?: string
}

export type SectionSheet<T, TInput> = Pick<
  SheetSpec<T, TInput>,
  "sheetName" | "fileName" | "schema" | "duplicateKey"
> & {
  /** Columns merged into one property when a row is read. */
  combined?: CombinedColumns
  /** Value of the type field for every record of this file. */
  section: string
  typeKey: string
  /** The type field is a list; a record belongs to every type in it. */
  multipleTypes?: boolean
  typeOptions: readonly { value: string; label: string }[]
  columns: SectionColumn<T>[]
}

/** Reuse the columns of the combined sheet under the labels of the form. */
export function sectionColumns<T>(base: SheetColumn<T>[]) {
  return (key: string, extra: Partial<SectionColumn<T>>): SectionColumn<T> => {
    const found = base.find((column) => column.key === key)
    if (!found) throw new Error(`Unknown Excel column: ${key}`)
    return { ...found, ...extra }
  }
}

/** Whether a record's type value (single or list) includes the section. */
export function inSection<T, TInput>(
  sheet: SectionSheet<T, TInput>,
  record: unknown
): boolean {
  const type = (record as Record<string, unknown>)[sheet.typeKey]
  return Array.isArray(type) ? type.includes(sheet.section) : type === sheet.section
}

/** The type column may be left empty: the sub-section already says it. */
const isRequired = <T, TInput>(
  sheet: SectionSheet<T, TInput>,
  column: SectionColumn<T>
) =>
  Boolean(column.required || column.requiredOnCreate) &&
  column.key !== sheet.typeKey

export async function buildSectionTemplate<T, TInput>(
  sheet: SectionSheet<T, TInput>
): Promise<ArrayBuffer> {
  const columns = sheet.columns.filter((column) => column.parse)
  const workbook = new ExcelJS.Workbook()
  // Start from the shared writer to get the widths and the dropdowns.
  await workbook.xlsx.load(
    await buildWorkbook({ ...sheet, columns }, [], {
      templateRows: CREATE_MANY_LIMIT,
    })
  )
  const worksheet = workbook.worksheets[0]
  columns.forEach((column, index) => {
    const header = worksheet.getCell(1, index + 1)
    if (isRequired(sheet, column)) header.value = `${column.header} (*)`
    if (column.note) header.note = column.note
    const sample = worksheet.getCell(2, index + 1)
    sample.value = column.sample ?? ""
    sample.numFmt = "@"
  })
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>
}

export type RowError = { row: number; message: string }

type ReadRow<TInput> = {
  row: number
  data: TInput
  /** Keys whose cell has a value; only these are written on update. */
  filled: string[]
  /** Headers of `requiredOnCreate` columns left empty; fatal for a new record. */
  missingOnCreate: string[]
}

type ReadSection<TInput> =
  | {
      total: number
      rows: ReadRow<TInput>[]
      errors: RowError[]
      /** Header texts and cells of each data row, for the error file. */
      headers: string[]
      cells: Map<number, string[]>
    }
  | { fileError: string }

export async function readSection<T, TInput>(
  sheet: SectionSheet<T, TInput>,
  file: ArrayBuffer
): Promise<ReadSection<TInput>> {
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(file)
  } catch {
    return { fileError: "Tệp không phải Excel (.xlsx) hợp lệ" }
  }
  const worksheet = workbook.worksheets[0]
  if (!worksheet) return { fileError: "Tệp không có trang tính nào" }

  const positions = new Map<string, number>()
  worksheet.getRow(1).eachCell((cell, index) => {
    positions.set(headerKey(cellText(cell.value)), index)
  })
  const columns = sheet.columns
    .filter((column) => column.parse)
    .map((column) => ({
      column,
      index: positions.get(headerKey(column.header)),
    }))
  if (columns.every(({ index }) => !index)) {
    return { fileError: "Dòng đầu tiên không có tiêu đề cột nào khớp với mẫu" }
  }

  const rows: ReadRow<TInput>[] = []
  const errors: RowError[] = []
  const cells = new Map<number, string[]>()
  let total = 0

  for (let number = 2; number <= worksheet.rowCount; number++) {
    const row = worksheet.getRow(number)
    const values = columns.map(({ column, index }) => ({
      column,
      text: index ? columnCellText(column, row.getCell(index)) : "",
    }))
    if (values.every(({ text }) => !text)) continue
    // The untouched example row of the template.
    if (
      values.every(({ column, text }) => text === (column.sample ?? "").trim())
    ) {
      continue
    }
    if (++total > CREATE_MANY_LIMIT) {
      return { fileError: `Mỗi lần chỉ nhập tối đa ${CREATE_MANY_LIMIT} dòng` }
    }
    cells.set(
      number,
      values.map(({ text }) => text)
    )

    const candidate: Record<string, unknown> = {}
    const problems: string[] = []
    const failed = new Set<string>()
    const empty: string[] = []
    const filled: string[] = []
    const missingOnCreate: string[] = []
    for (const { column, text } of values) {
      if (!text) {
        if (column.key === sheet.typeKey) continue
        if (column.requiredOnCreate) {
          // Decided once we know whether the row is a new record.
          candidate[column.key] = column.requiredOnCreate.standIn
          missingOnCreate.push(column.header)
          continue
        }
        if (column.required) {
          problems.push(`Thiếu ${column.header}`)
          failed.add(column.key)
        } else {
          empty.push(column.key)
        }
        continue
      }
      filled.push(column.key)
      try {
        candidate[column.key] = column.parse!(text)
      } catch (error) {
        problems.push((error as Error).message)
        failed.add(column.key)
      }
    }

    if (sheet.combined) {
      const { keys, key } = sheet.combined
      const hasValue = mergeCombinedColumns(
        sheet.combined,
        candidate,
        problems,
        failed
      )
      // One property: written on update only when one of its cells has a value.
      const drop = (list: string[]) => {
        const kept = list.filter((item) => !keys.includes(item))
        list.length = 0
        list.push(...kept)
      }
      drop(empty)
      drop(filled)
      if (hasValue) filled.push(key)
    }

    const type = candidate[sheet.typeKey]
    if (type !== undefined && !inSection(sheet, candidate)) {
      const label = [type]
        .flat()
        .map((v) => sheet.typeOptions.find((o) => o.value === v)?.label)
        .join(", ")
      problems.push(`Dòng thuộc mục "${label}", không phải "${sheet.sheetName}"`)
      failed.add(sheet.typeKey)
    }
    // A list keeps the other types written in the cell.
    if (type === undefined || !sheet.multipleTypes) {
      candidate[sheet.typeKey] = sheet.multipleTypes
        ? [sheet.section]
        : sheet.section
    }

    const parsed = sheet.schema.safeParse(candidate)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0])
        if (failed.has(key)) continue
        failed.add(key)
        const header = sheet.columns.find((c) => c.key === key)?.header
        problems.push(header ? `${header}: ${issue.message}` : issue.message)
      }
    }

    if (problems.length > 0 || !parsed.success) {
      errors.push({ row: number, message: problems.join("; ") })
    } else {
      // Optional fields left empty are stored as null.
      const data = { ...parsed.data } as Record<string, unknown>
      for (const key of empty) data[key] = null
      rows.push({
        row: number,
        data: data as TInput,
        filled,
        missingOnCreate,
      })
    }
  }

  return {
    total,
    rows,
    errors,
    headers: columns.map(({ column }) => column.header),
    cells,
  }
}

/** The failed rows as typed, plus the reason; it can be fixed and re-imported
 * because the extra columns are ignored. */
async function buildErrorFile(
  headers: string[],
  cells: Map<number, string[]>,
  errors: RowError[]
): Promise<string> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet("Dòng lỗi", {
    views: [{ state: "frozen", ySplit: 1 }],
  })
  sheet.columns = [
    ...headers.map((header) => ({
      header,
      width: 20,
      style: { numFmt: "@" },
    })),
    { header: "Dòng trong tệp", width: 16 },
    { header: "Lỗi", width: 70 },
  ]
  sheet.getRow(1).font = { bold: true }
  for (const { row, message } of errors) {
    sheet.addRow([...(cells.get(row) ?? []), row, message])
  }
  const buffer = await workbook.xlsx.writeBuffer()
  return Buffer.from(buffer).toString("base64")
}

export type DuplicateAction = "skip" | "update"

export type SectionImportResult = {
  total: number
  created: number
  updated: number
  skipped: number
  failed: number
  errors: RowError[]
  /** .xlsx of the failed rows, base64. */
  errorFile: string | null
}

export async function importSection<T extends BaseRecord, TInput>(
  sheet: SectionSheet<T, TInput>,
  repository: Repository<T>,
  file: ArrayBuffer,
  duplicates: DuplicateAction | null,
  actor: Actor
): Promise<
  | { fileError: string }
  | { duplicateRows: number[] }
  | { result: SectionImportResult }
> {
  const read = await readSection(sheet, file)
  if ("fileError" in read) return read
  const { total, rows, errors, headers, cells } = read
  if (total === 0) return { fileError: "Tệp không có dòng dữ liệu nào" }

  // With several types per record, only those already in this section match.
  const existing = new Map(
    (await repository.list())
      .filter((record) => !sheet.multipleTypes || inSection(sheet, record))
      .map((record) => [
      sheet.duplicateKey(record),
      record,
    ])
  )
  const added: ReadRow<TInput>[] = []
  const matched: (ReadRow<TInput> & { id: string })[] = []
  const seen = new Map<string, number>()
  // A new record needs every `requiredOnCreate` value; report the file row.
  const addNew = (item: ReadRow<TInput>) => {
    if (item.missingOnCreate.length > 0) {
      errors.push({
        row: item.row,
        message: `Thiếu ${item.missingOnCreate.join(", ")}`,
      })
      return
    }
    added.push(item)
  }
  for (const item of rows) {
    const key = sheet.duplicateKey(item.data)
    if (key === null) {
      addNew(item)
      continue
    }
    if (seen.has(key)) {
      errors.push({ row: item.row, message: `Trùng với dòng ${seen.get(key)}` })
      continue
    }
    seen.set(key, item.row)
    const record = existing.get(key)
    if (!record) {
      addNew(item)
      continue
    }
    const type = (record as Record<string, unknown>)[sheet.typeKey]
    if (!inSection(sheet, record)) {
      // Updating it would move it out of its own sub-section.
      const label = sheet.typeOptions.find((o) => o.value === type)?.label
      errors.push({ row: item.row, message: `Đã có ở mục "${label}"` })
      continue
    }
    matched.push({ ...item, id: record.id })
  }

  // Nothing is written before the user has chosen.
  if (matched.length > 0 && !duplicates) {
    return { duplicateRows: matched.map((item) => item.row) }
  }

  const created = added.length
    ? await repository.createMany(
        added.map((item) => item.data as unknown as WritableData<T>),
        actor
      )
    : 0

  let updated = 0
  let skipped = 0
  for (const item of matched) {
    if (duplicates === "skip") {
      skipped++
      continue
    }
    // Only cells with a value, so an empty one never erases saved data.
    const data = item.data as Record<string, unknown>
    const patch = Object.fromEntries(item.filled.map((key) => [key, data[key]]))
    if (
      await repository.update(
        item.id,
        patch as Partial<WritableData<T>>,
        actor
      )
    ) {
      updated++
    } else {
      errors.push({ row: item.row, message: "Không tìm thấy bản ghi để sửa" })
    }
  }

  errors.sort((a, b) => a.row - b.row)
  return {
    result: {
      total,
      created,
      updated,
      skipped,
      failed: errors.length,
      errors,
      errorFile: errors.length
        ? await buildErrorFile(headers, cells, errors)
        : null,
    },
  }
}
