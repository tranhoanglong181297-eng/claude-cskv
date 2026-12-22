import {
  fail,
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { resolveImages } from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-image-repository"
import {
  banDieuHanhRepository,
  isCccdTaken,
} from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-repository"
import {
  banDieuHanhInputSchema,
  banDieuHanhUpdateSchema,
  withoutPrivateData,
} from "@/modules/ban-dieu-hanh/services/types/ban-dieu-hanh-types"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy thành viên"

// GET /api/ban-dieu-hanh/:id (CCCD and photos for admins only)
export const GET = withAuth<Params>(async (_request, { params, user }) => {
  const record = await banDieuHanhRepository.getById(params.id)
  if (!record) return notFound(NOT_FOUND)
  return ok(hasAdminAccess(user) ? record : withoutPrivateData(record))
})

// PATCH /api/ban-dieu-hanh/:id (admins only)
export const PATCH = withAuth<Params>(
  async (request, { params, actor }) => {
    const parsed = await parseBody(request, banDieuHanhUpdateSchema)
    if ("response" in parsed) return parsed.response

    const existing = await banDieuHanhRepository.getById(params.id)
    if (!existing) return notFound(NOT_FOUND)

    // Validate the record as it will look after the update.
    const merged = validate(
      { ...existing, ...parsed.data },
      banDieuHanhInputSchema
    )
    if ("response" in merged) return merged.response

    if (await isCccdTaken(merged.data.soCccd, params.id)) {
      return fail("Số CCCD đã có trong danh sách", 409, {
        soCccd: ["Số CCCD đã có trong danh sách"],
      })
    }

    const images = await resolveImages(merged.data.hinhAnh, existing.hinhAnh)
    if ("response" in images) return images.response

    const record = await images.commit(() =>
      banDieuHanhRepository.update(
        params.id,
        { ...merged.data, hinhAnh: images.ids },
        actor
      )
    )
    return record
      ? ok(record, "Đã cập nhật thành viên")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được sửa thành viên",
  }
)

// DELETE /api/ban-dieu-hanh/:id — soft delete (admins only)
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await banDieuHanhRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa thành viên")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa thành viên",
  }
)
