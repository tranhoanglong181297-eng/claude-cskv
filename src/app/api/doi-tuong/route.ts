import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { HALF_LOCATION_ERROR, hasHalfLocation } from "@/lib/coordinates"
import {
  doiTuongRepository,
  isAlreadyManaged,
  withoutLocation,
} from "@/modules/doi-tuong/services/doi-tuong-repository"
import { resolveImage } from "@/modules/doi-tuong/services/doi-tuong-image-repository"
import { doiTuongInputSchema } from "@/modules/doi-tuong/services/types/doi-tuong-types"

// GET /api/doi-tuong — list (any signed-in user; location for admins only)
export const GET = withAuth(async (_request, { user }) => {
  const records = await doiTuongRepository.list()
  return ok(hasAdminAccess(user) ? records : records.map(withoutLocation))
})

// POST /api/doi-tuong — create (admins only)
export const POST = withAuth(
  async (request, { actor }) => {
    const parsed = await parseBody(request, doiTuongInputSchema)
    if ("response" in parsed) return parsed.response

    const input = {
      ...parsed.data,
      soCccd: parsed.data.soCccd ?? null,
    }

    if (hasHalfLocation(input)) {
      return fail("Dữ liệu không hợp lệ", 400, {
        viTri: [HALF_LOCATION_ERROR],
      })
    }

    if (await isAlreadyManaged(input)) {
      return fail("Người này đã được quản lý ở cùng loại đối tượng", 409, {
        soCccd: ["Số CCCD đã có trong danh sách quản lý"],
      })
    }

    const image = await resolveImage(input.hinhAnh, null)
    if ("response" in image) return image.response

    const record = await image.commit(() =>
      doiTuongRepository.create({ ...input, hinhAnh: image.id }, actor)
    )
    return ok(record, "Đã thêm đối tượng", 201)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được thêm đối tượng",
  }
)
