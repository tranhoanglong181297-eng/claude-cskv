import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { resolveImages } from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-image-repository"
import {
  banDieuHanhRepository,
  isCccdTaken,
} from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-repository"
import {
  banDieuHanhInputSchema,
  withoutPrivateData,
} from "@/modules/ban-dieu-hanh/services/types/ban-dieu-hanh-types"

// GET /api/ban-dieu-hanh — list (any signed-in user; CCCD and photos for admins only)
export const GET = withAuth(async (_request, { user }) => {
  const records = await banDieuHanhRepository.list()
  return ok(hasAdminAccess(user) ? records : records.map(withoutPrivateData))
})

// POST /api/ban-dieu-hanh — create (admins only)
export const POST = withAuth(
  async (request, { actor }) => {
    const parsed = await parseBody(request, banDieuHanhInputSchema)
    if ("response" in parsed) return parsed.response
    const input = parsed.data

    if (await isCccdTaken(input.soCccd)) {
      return fail("Số CCCD đã có trong danh sách", 409, {
        soCccd: ["Số CCCD đã có trong danh sách"],
      })
    }

    const images = await resolveImages(input.hinhAnh, null)
    if ("response" in images) return images.response

    const record = await images.commit(() =>
      banDieuHanhRepository.create({ ...input, hinhAnh: images.ids }, actor)
    )
    return ok(record, "Đã thêm thành viên ban điều hành khu phố", 201)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được thêm thành viên",
  }
)
