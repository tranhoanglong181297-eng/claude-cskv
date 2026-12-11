import { ok, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

// POST /api/doi-tuong/seed — admins only
export const POST = withAuth(
  async (_request, { actor }) => {
    const count = await doiTuongRepository.seed(actor)
    return ok(
      await doiTuongRepository.list(),
      `Đã nạp ${count} đối tượng mẫu`
    )
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nạp dữ liệu mẫu",
  }
)
