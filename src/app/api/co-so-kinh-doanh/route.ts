import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { HALF_LOCATION_ERROR, hasHalfLocation } from "@/lib/coordinates"
import { resolveImage } from "@/modules/co-so-kinh-doanh/services/co-so-image-repository"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"
import {
  coSoInputSchema,
  withoutPersonalData,
} from "@/modules/co-so-kinh-doanh/services/types/co-so-types"

// GET /api/co-so-kinh-doanh — list (any signed-in user; owner's CCCD for admins only)
export const GET = withAuth(async (_request, { user }) => {
  const records = await coSoRepository.list()
  return ok(hasAdminAccess(user) ? records : records.map(withoutPersonalData))
})

// POST /api/co-so-kinh-doanh — create (any signed-in user)
export const POST = withAuth(async (request, { actor, user }) => {
  const parsed = await parseBody(request, coSoInputSchema)
  if ("response" in parsed) return parsed.response
  // Only admins handle the owner's CCCD.
  if (!hasAdminAccess(user)) parsed.data.soCccdChuCoSo = ""

  if (hasHalfLocation(parsed.data)) {
    return fail("Dữ liệu không hợp lệ", 400, {
      viTri: [HALF_LOCATION_ERROR],
    })
  }

  const image = await resolveImage(parsed.data.hinhAnh, null)
  if ("response" in image) return image.response

  const record = await image.commit(() =>
    coSoRepository.create({ ...parsed.data, hinhAnh: image.id }, actor)
  )
  return ok(
    hasAdminAccess(user) ? record : withoutPersonalData(record),
    "Đã thêm cơ sở kinh doanh",
    201
  )
})
