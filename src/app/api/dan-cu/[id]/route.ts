import {
  notFound,
  ok,
  parseBody,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  danCuRepository,
  findTodayRecord,
} from "@/modules/dan-cu/services/dan-cu-repository"
import { todayInVietnam } from "@/modules/dan-cu/services/dan-cu-periods"
import { danCuCreateSchema } from "@/modules/dan-cu/services/types/dan-cu-types"
import { needsConfirm } from "../confirm"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy số liệu dân cư"

// GET /api/dan-cu/:id
export const GET = withAuth<Params>(async (_request, { params }) => {
  const record = await danCuRepository.getById(params.id)
  return record ? ok(record) : notFound(NOT_FOUND)
})

// PATCH /api/dan-cu/:id — saves the figures under today's date. History is
// kept: a record of an earlier day is never changed, the figures become a new
// record. If the neighborhood already has another record today, that one is
// updated (after confirmation).
export const PATCH = withAuth<Params>(async (request, { params, actor }) => {
  const parsed = await parseBody(request, danCuCreateSchema)
  if ("response" in parsed) return parsed.response

  const existing = await danCuRepository.getById(params.id)
  if (!existing) return notFound(NOT_FOUND)

  const { overwrite, ...input } = parsed.data
  const today = todayInVietnam()
  const data = { ...input, ngayCapNhat: today }

  const other = await findTodayRecord(data.khuPho, params.id)
  if (other && !overwrite) return needsConfirm()

  const targetId =
    other?.id ?? (existing.ngayCapNhat === today ? existing.id : null)
  if (!targetId) {
    const created = await danCuRepository.create(data, actor)
    return ok(created, "Đã lưu số liệu mới, số liệu cũ được giữ lại", 201)
  }

  const record = await danCuRepository.update(targetId, data, actor)
  return record
    ? ok(record, "Đã cập nhật số liệu dân cư")
    : notFound(NOT_FOUND)
})

// DELETE /api/dan-cu/:id — soft delete (admins only)
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await danCuRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa số liệu dân cư")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa số liệu dân cư",
  }
)
