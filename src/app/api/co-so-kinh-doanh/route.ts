import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { HALF_LOCATION_ERROR, hasHalfLocation } from "@/lib/coordinates"
import { resolveImage } from "@/modules/co-so-kinh-doanh/services/co-so-image-repository"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"
import { coSoInputSchema } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"

// GET /api/co-so-kinh-doanh — list (any signed-in user)
export const GET = withAuth(async () => ok(await coSoRepository.list()))

// POST /api/co-so-kinh-doanh — create (any signed-in user)
export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, coSoInputSchema)
  if ("response" in parsed) return parsed.response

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
  return ok(record, "Đã thêm cơ sở kinh doanh", 201)
})
