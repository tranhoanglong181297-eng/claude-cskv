import {
  fail,
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  danCuRepository,
  isPeriodTaken,
} from "@/modules/dan-cu/services/dan-cu-repository"
import {
  danCuInputSchema,
  danCuUpdateSchema,
} from "@/modules/dan-cu/services/types/dan-cu-types"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy số liệu dân cư"

// GET /api/dan-cu/:id
export const GET = withAuth<Params>(async (_request, { params }) => {
  const record = await danCuRepository.getById(params.id)
  return record ? ok(record) : notFound(NOT_FOUND)
})

// PATCH /api/dan-cu/:id
export const PATCH = withAuth<Params>(async (request, { params, actor }) => {
  const parsed = await parseBody(request, danCuUpdateSchema)
  if ("response" in parsed) return parsed.response

  const existing = await danCuRepository.getById(params.id)
  if (!existing) return notFound(NOT_FOUND)

  const merged = validate({ ...existing, ...parsed.data }, danCuInputSchema)
  if ("response" in merged) return merged.response

  if (await isPeriodTaken(merged.data, params.id)) {
    return fail("Khu phố này đã có số liệu của kỳ đã chọn", 409)
  }

  const record = await danCuRepository.update(params.id, merged.data, actor)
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
