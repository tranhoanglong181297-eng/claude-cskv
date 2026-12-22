import { notFound, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { imageResponse } from "@/lib/images/image-response"
import { readImage } from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-image-repository"
import { banDieuHanhRepository } from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-repository"

// GET /api/ban-dieu-hanh/:id/hinh-anh/:imageId — private: admins only, never cached
export const GET = withAuth<{ id: string; imageId: string }>(
  async (_request, { params }) => {
    const record = await banDieuHanhRepository.getById(params.id)
    // Only photos that belong to this record can be read through it.
    if (!record?.hinhAnh?.includes(params.imageId)) {
      return notFound("Không tìm thấy hình ảnh")
    }
    return imageResponse(await readImage(params.imageId))
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xem hình ảnh",
  }
)
