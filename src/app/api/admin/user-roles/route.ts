import { ok, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { listUserRoles } from "@/modules/users/services/role-repository"

export const GET = withAuth(async () => ok(await listUserRoles()), { authorize: hasAdminAccess })
