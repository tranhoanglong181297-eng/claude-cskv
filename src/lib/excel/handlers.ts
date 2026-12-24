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
  repository: Repository<T>,
  options?: Pick<NonNullable<Parameters<typeof withAuth>[1]>, "guard">
) {
  // Bulk import and export are for administrators only.
  const access = {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nhập, xuất dữ liệu",
    ...options,
  }

  // POST export — the records shown in the table, in the same order.
  const exportRecords = withAuth(async (request) => {
    const parsed = await parseBody(request, exportSchema)
    if ("response" in parsed) return parsed.response

    const byId = new Map(
      (await repository.list()).map((record) => [record.id, record])
    )
    const records = parsed.data.ids.flatMap((id) => byId.get(id) ?? [])
    const content = await buildWorkbook(spec, records, { numbered: true })
    return xlsx(content, spec.fileName)
  }, access)

  // GET import — empty template.
  const template = withAuth(
    async () =>
      xlsx(
        await buildWorkbook(
          spec.templateInputOnly
            ? { ...spec, columns: spec.columns.filter((c) => c.parse) }
            : spec,
          [],
          { templateRows: CREATE_MANY_LIMIT }
        ),
        `mau-nhap-${spec.fileName}`
      ),
    access
  )

  // POST import — all rows are saved, or none.
  const importRecords = withAuth(async (request, { actor }) => {
    let file: FormDataEntryValue | null
    let overwrite = false
    try {
      const form = await request.formData()
      file = form.get("file")
      overwrite = form.get("overwrite") === "true"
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
    const existing = new Map(
      (await repository.list()).map((record) => [
        spec.duplicateKey(record),
        record.id,
      ])
    )
    const replaced: { id: string; data: (typeof rows)[number]["data"] }[] = []
    const added: typeof replaced[number]["data"][] = []
    const seen = new Map<string, number>()
    for (const { row, data } of rows) {
      const key = spec.duplicateKey(data)
      if (key === null) {
        added.push(data)
        continue
      }
      const id = existing.get(key)
      if (seen.has(key)) {
        errors.push(`Dòng ${row}: trùng với dòng ${seen.get(key)}`)
      } else if (id === undefined) {
        added.push(data)
      } else if (spec.replace) {
        replaced.push({ id, data })
      } else {
        errors.push(`Dòng ${row}: đã có trong danh sách`)
      }
      seen.set(key, row)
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

    if (spec.replace && replaced.length > 0 && !overwrite) {
      return fail("Cần xác nhận trước khi nhập", 409, {
        _confirm: [spec.replace.message(replaced.map((item) => item.data))],
      })
    }

    const prepare = (data: (typeof added)[number]) =>
      (spec.replace?.prepare(data) ?? data) as unknown as WritableData<T>
    let count = added.length
      ? await repository.createMany(added.map(prepare), actor)
      : 0
    for (const { id, data } of replaced) {
      if (await repository.update(id, prepare(data), actor)) count++
    }
    return ok({ count }, `Đã nhập ${count} dòng`, 201)
  }, access)

  return { exportRecords, template, importRecords }
}
