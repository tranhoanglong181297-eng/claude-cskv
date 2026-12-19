import { withAuth } from "@/lib/api/route-helpers"
import { imageResponse } from "@/lib/images/image-response"
import { readImage } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-image-repository"
import { diaDiemRepository } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-repository"

// GET /api/dia-diem-nguoi-nuoc-ngoai/:id/hinh-anh — any signed-in user, never cached
export const GET = withAuth<{ id: string }>(async (_request, { params }) => {
  const record = await diaDiemRepository.getById(params.id)
  return imageResponse(
    record?.hinhAnh ? await readImage(record.hinhAnh) : null
  )
})
