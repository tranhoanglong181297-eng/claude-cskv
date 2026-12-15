import { withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { imageResponse } from "@/lib/images/image-response"
import { readImage } from "@/modules/doi-tuong/services/doi-tuong-image-repository"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

// GET /api/doi-tuong/:id/hinh-anh — sensitive: admins only, never cached
export const GET = withAuth<{ id: string }>(
  async (_request, { params }) => {
    const record = await doiTuongRepository.getById(params.id)
    const image = record?.hinhAnh ? await readImage(record.hinhAnh) : null
    return imageResponse(image)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xem hình ảnh đối tượng",
  }
)
