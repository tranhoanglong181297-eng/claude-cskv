// SERVER ONLY — API handlers for Excel export, template and import.
import { NextResponse } from "next/server"
import { z } from "zod"

import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  CREATE_MANY_LIMIT,
  type BaseRecord,
  type Repository,
  type WritableData,
} from "@/lib/firebase/repository"

import { buildWorkbook, readWorkbook, type SheetSpec } from "./sheet"

const MAX_FILE_BYTES = 2 * 1024 * 1024
const MAX_ERRORS = 100

const exportSchema = z.object({ ids: z.array(z.string()).max(20000) })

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

export function createExcelHandlers<T extends BaseRecord, TInput>(
  spec: SheetSpec<T, TInput>,
  repository: Repository<T>
) {
  // Bulk import and export are for administrators only.
  const access = {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nhập, xuất dữ liệu",
  }

  // POST export — the records shown in the table, in the same order.
  const exportRecords = withAuth(async (request) => {
    const parsed = await parseBody(request, exportSchema)
    if ("response" in parsed) return parsed.response

    const byId = new Map(
      (await repository.list()).map((record) => [record.id, record])
    )
    const records = parsed.data.ids.flatMap((id) => byId.get(id) ?? [])
    return xlsx(await buildWorkbook(spec, records), spec.fileName)
  }, access)

  // GET import — empty template.
  const template = withAuth(
    async () =>
      xlsx(
        await buildWorkbook(spec, [], { templateRows: CREATE_MANY_LIMIT }),
        `mau-nhap-${spec.fileName}`
      ),
    access
  )

  // POST import — all rows are saved, or none.
  const importRecords = withAuth(async (request, { actor }) => {
    let file: FormDataEntryValue | null
    try {
      file = (await request.formData()).get("file")
    } catch {
      file = null
    }
    if (!(file instanceof File)) return fail("Vui lòng chọn tệp Excel", 400)
    if (file.size > MAX_FILE_BYTES) {
      return fail("Dung lượng tệp tối đa là 2 MB", 400)
    }

    const result = await readWorkbook(
      spec,
      await file.arrayBuffer(),
      CREATE_MANY_LIMIT
    )
    if ("fileError" in result) return fail(result.fileError, 400)

    const { rows, errors } = result
    const existing = new Set(
      (await repository.list()).map(spec.duplicateKey)
    )
    const seen = new Map<string, number>()
    for (const { row, data } of rows) {
      const key = spec.duplicateKey(data)
      if (key === null) continue
      if (existing.has(key)) {
        errors.push(`Dòng ${row}: đã có trong danh sách`)
      } else if (seen.has(key)) {
        errors.push(`Dòng ${row}: trùng với dòng ${seen.get(key)}`)
      } else {
        seen.set(key, row)
      }
    }

    if (errors.length > 0) {
      const shown = errors.slice(0, MAX_ERRORS)
      if (errors.length > MAX_ERRORS) {
        shown.push(`… và ${errors.length - MAX_ERRORS} lỗi khác`)
      }
      return fail("Chưa nhập dòng nào. Vui lòng sửa các lỗi sau.", 400, {
        rows: shown,
      })
    }
    if (rows.length === 0) return fail("Tệp không có dòng dữ liệu nào", 400)

    const count = await repository.createMany(
      rows.map(({ data }) => data as unknown as WritableData<T>),
      actor
    )
    return ok({ count }, `Đã nhập ${count} dòng`, 201)
  }, access)

  return { exportRecords, template, importRecords }
}
