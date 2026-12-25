// SERVER ONLY — API handlers for the Excel file of one sub-section.
import { NextResponse } from "next/server"

import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import type { BaseRecord, Repository } from "@/lib/firebase/repository"

import { exportFieldsOf, exportSchema, pickColumns } from "./export"
import {
  buildSectionTemplate,
  importSection,
  inSection,
  type SectionSheet,
} from "./sections"
import { buildWorkbook } from "./sheet"

const MAX_FILE_BYTES = 2 * 1024 * 1024

type Params = { section: string }

const unknownSection = () => fail("Không tìm thấy mục dữ liệu", 404)

function xlsx(content: ArrayBuffer, fileName: string) {
  return new NextResponse(content, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  })
}

export function createSectionExcelHandlers<T extends BaseRecord, TInput>(
  getSheet: (section: string) => SectionSheet<T, TInput> | null,
  repository: Repository<T>
) {
  // Bulk import and export are for administrators only.
  const access = {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nhập, xuất dữ liệu",
  }

  // GET export — the fields that can be chosen.
  const exportFields = withAuth<Params>(async (_request, { params }) => {
    const sheet = getSheet(params.section)
    if (!sheet) return unknownSection()
    return ok(exportFieldsOf(sheet.columns))
  }, access)

  // POST export — the chosen records of this sub-section and fields.
  const exportRecords = withAuth<Params>(async (request, { params }) => {
    const sheet = getSheet(params.section)
    if (!sheet) return unknownSection()
    const parsed = await parseBody(request, exportSchema)
    if ("response" in parsed) return parsed.response

    const columns = pickColumns(sheet.columns, parsed.data.fields)
    if (!columns) return fail("Trường xuất dữ liệu không hợp lệ", 400)
    const byId = new Map(
      (await repository.list()).map((record) => [record.id, record])
    )
    const records = parsed.data.ids
      .flatMap((id) => byId.get(id) ?? [])
      .filter((record) => inSection(sheet, record))
    const content = await buildWorkbook({ ...sheet, columns }, records, {
      numbered: true,
    })
    return xlsx(content, sheet.fileName)
  }, access)

  // GET — template with one example row.
  const template = withAuth<Params>(async (_request, { params }) => {
    const sheet = getSheet(params.section)
    if (!sheet) return unknownSection()
    return xlsx(await buildSectionTemplate(sheet), `mau-nhap-${sheet.fileName}`)
  }, access)

  // POST — import the valid rows.
  const importRecords = withAuth<Params>(async (request, { params, actor }) => {
    const sheet = getSheet(params.section)
    if (!sheet) return unknownSection()

    const form = await request.formData().catch(() => null)
    const file = form?.get("file")
    if (!(file instanceof File)) return fail("Vui lòng chọn tệp Excel", 400)
    if (file.size > MAX_FILE_BYTES) {
      return fail("Dung lượng tệp tối đa là 2 MB", 400)
    }
    const choice = form?.get("duplicates")
    const duplicates = choice === "skip" || choice === "update" ? choice : null

    const outcome = await importSection(
      sheet,
      repository,
      await file.arrayBuffer(),
      duplicates,
      actor
    )
    if ("fileError" in outcome) return fail(outcome.fileError, 400)
    if ("duplicateRows" in outcome) {
      const { duplicateRows } = outcome
      const shown = duplicateRows.slice(0, 20).join(", ")
      return fail("Cần chọn cách xử lý dữ liệu trùng", 409, {
        _confirm: [
          `${duplicateRows.length} dòng đã có trong danh sách (dòng ${shown}${duplicateRows.length > 20 ? ", …" : ""}).`,
        ],
      })
    }
    return ok(outcome.result, "Đã xử lý tệp")
  }, access)

  return { exportFields, exportRecords, template, importRecords }
}
