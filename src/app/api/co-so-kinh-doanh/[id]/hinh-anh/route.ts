import { withAuth } from "@/lib/api/route-helpers"
import { imageResponse } from "@/lib/images/image-response"
import { readImage } from "@/modules/co-so-kinh-doanh/services/co-so-image-repository"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"

// GET /api/co-so-kinh-doanh/:id/hinh-anh — any signed-in user, never cached
export const GET = withAuth<{ id: string }>(async (_request, { params }) => {
  const record = await coSoRepository.getById(params.id)
  return imageResponse(
    record?.hinhAnh ? await readImage(record.hinhAnh) : null
  )
})
