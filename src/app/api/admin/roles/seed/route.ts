import { ok, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { roleMockData } from "@/modules/users/services/role-mock-data"
import { seedRoles } from "@/modules/users/services/role-repository"

// POST /api/admin/roles/seed — create the default role definitions
export const POST = withAuth(
  async (_request, { actor }) =>
    ok(await seedRoles(roleMockData, actor), "Đã nạp role mặc định"),
  { authorize: hasAdminAccess }
)
