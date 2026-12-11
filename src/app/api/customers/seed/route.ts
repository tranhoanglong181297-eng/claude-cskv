import { hasAdminAccess } from "@/lib/auth/permissions"
import { ok, withAuth } from "@/lib/api/route-helpers"
import { customerRepository } from "@/modules/customers/services/customer-repository"

// POST /api/customers/seed — write sample data (Firestore) or reset the
// in-memory sample data (mock mode). Admins only.
export const POST = withAuth(
  async (_request, { actor }) => {
    const count = await customerRepository.seed(actor)
    const customers = await customerRepository.list()
    return ok(customers, `Đã nạp ${count} khách hàng mẫu`)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được nạp dữ liệu mẫu",
  }
)
