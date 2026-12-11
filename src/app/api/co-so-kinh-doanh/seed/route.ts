import { ok, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"

// POST /api/co-so-kinh-doanh/seed — admins only
export const POST = withAuth(
  async (_request, { actor }) => {
    const count = await coSoRepository.seed(actor)
    return ok(await coSoRepository.list(), `Đã nạp ${count} cơ sở mẫu`)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nạp dữ liệu mẫu",
  }
)
