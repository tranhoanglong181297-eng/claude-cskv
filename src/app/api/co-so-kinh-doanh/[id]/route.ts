import {
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"
import {
  coSoInputSchema,
  coSoUpdateSchema,
} from "@/modules/co-so-kinh-doanh/services/types/co-so-types"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy cơ sở kinh doanh"

// GET /api/co-so-kinh-doanh/:id
export const GET = withAuth<Params>(async (_request, { params }) => {
  const record = await coSoRepository.getById(params.id)
  return record ? ok(record) : notFound(NOT_FOUND)
})

// PATCH /api/co-so-kinh-doanh/:id
export const PATCH = withAuth<Params>(async (request, { params, actor }) => {
  const parsed = await parseBody(request, coSoUpdateSchema)
  if ("response" in parsed) return parsed.response

  const existing = await coSoRepository.getById(params.id)
  if (!existing) return notFound(NOT_FOUND)

  // Validate the record as it will look after the update.
  const merged = validate({ ...existing, ...parsed.data }, coSoInputSchema)
  if ("response" in merged) return merged.response

  const record = await coSoRepository.update(params.id, merged.data, actor)
  return record
    ? ok(record, "Đã cập nhật cơ sở kinh doanh")
    : notFound(NOT_FOUND)
})

// DELETE /api/co-so-kinh-doanh/:id — soft delete (admins only)
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await coSoRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa cơ sở kinh doanh")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa cơ sở kinh doanh",
  }
)
