import { fail, ok, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  danCuRepository,
  isSeedBlocked,
} from "@/modules/dan-cu/services/dan-cu-repository"

// POST /api/dan-cu/seed — admins only
export const POST = withAuth(
  async (_request, { actor }) => {
    if (await isSeedBlocked()) {
      return fail(
        "Đã có số liệu nhập tay trùng ngày với dữ liệu mẫu nên không thể nạp",
        409
      )
    }

    const count = await danCuRepository.seed(actor)
    return ok(await danCuRepository.list(), `Đã nạp ${count} bản ghi mẫu`)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nạp dữ liệu mẫu",
  }
)
