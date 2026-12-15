import {
  fail,
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { HALF_LOCATION_ERROR, hasHalfLocation } from "@/lib/coordinates"
import {
  doiTuongRepository,
  isAlreadyManaged,
  withoutLocation,
} from "@/modules/doi-tuong/services/doi-tuong-repository"
import { resolveImage } from "@/modules/doi-tuong/services/doi-tuong-image-repository"
import {
  doiTuongInputSchema,
  doiTuongUpdateSchema,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy đối tượng"

// GET /api/doi-tuong/:id (location for admins only)
export const GET = withAuth<Params>(async (_request, { params, user }) => {
  const record = await doiTuongRepository.getById(params.id)
  if (!record) return notFound(NOT_FOUND)
  return ok(hasAdminAccess(user) ? record : withoutLocation(record))
})

// PATCH /api/doi-tuong/:id (admins only)
export const PATCH = withAuth<Params>(
  async (request, { params, actor }) => {
    const parsed = await parseBody(request, doiTuongUpdateSchema)
    if ("response" in parsed) return parsed.response

    const existing = await doiTuongRepository.getById(params.id)
    if (!existing) return notFound(NOT_FOUND)

    // Validate the record as it will look after the update.
    const merged = validate(
      { ...existing, ...parsed.data },
      doiTuongInputSchema
    )
    if ("response" in merged) return merged.response

    if (hasHalfLocation(merged.data)) {
      return fail("Dữ liệu không hợp lệ", 400, {
        viTri: [HALF_LOCATION_ERROR],
      })
    }

    if (await isAlreadyManaged(merged.data, params.id)) {
      return fail("Người này đã được quản lý ở cùng loại đối tượng", 409, {
        soCccd: ["Số CCCD đã có trong danh sách quản lý"],
      })
    }

    const image = await resolveImage(merged.data.hinhAnh, existing.hinhAnh)
    if ("response" in image) return image.response

    const record = await image.commit(() =>
      doiTuongRepository.update(
        params.id,
        { ...merged.data, hinhAnh: image.id },
        actor
      )
    )
    return record ? ok(record, "Đã cập nhật đối tượng") : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được sửa đối tượng",
  }
)

// DELETE /api/doi-tuong/:id — soft delete (admins only)
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await doiTuongRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa đối tượng")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa đối tượng",
  }
)
