import { notFound, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { imageResponse } from "@/lib/images/image-response"
import { requireUnlock } from "@/modules/pandora/services/pandora-access"
import { readImage } from "@/modules/pandora/services/pandora-image-repository"
import { toClientRecords } from "@/modules/pandora/services/pandora-links"
import { pandoraRepository } from "@/modules/pandora/services/pandora-repository"

// GET /api/pandora/:id/hinh-anh/:imageId — admins only, never cached
export const GET = withAuth<{ id: string; imageId: string }>(
  async (_request, { params, user }) => {
    const record = await pandoraRepository.getById(params.id)
    // Only photos that belong to this profile, and that its own page shows.
    const [visible] = record ? await toClientRecords([record], user) : []
    if (!visible?.hinhAnh?.some((photo) => photo.anh === params.imageId)) {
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
