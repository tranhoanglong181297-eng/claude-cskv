import { notFound, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { imageResponse } from "@/lib/images/image-response"
import { requireUnlock } from "@/modules/nghi-van/services/nghi-van-access"
import { readImage } from "@/modules/nghi-van/services/nghi-van-image-repository"
import { nghiVanRepository } from "@/modules/nghi-van/services/nghi-van-repository"

// GET /api/nghi-van/:id/hinh-anh/:imageId — sensitive: admins only, never cached
export const GET = withAuth<{ id: string; imageId: string }>(
  async (_request, { params }) => {
    const record = await nghiVanRepository.getById(params.id)
    // Only photos that belong to this entry can be read through it.
    if (!record?.hinhAnh?.some((photo) => photo.anh === params.imageId)) {
      return notFound("Không tìm thấy hình ảnh")
    }
    return imageResponse(await readImage(params.imageId))
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được xem hình ảnh",
  }
)
