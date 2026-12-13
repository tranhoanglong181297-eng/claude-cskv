import { notFound, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  deleteRole,
  updateRole,
} from "@/modules/users/services/role-repository"
import { roleFormSchema } from "@/modules/users/services/types/user-types"

export const PATCH = withAuth<{ id: string }>(
  async (request, { params, actor }) => {
    const parsed = await parseBody(request, roleFormSchema)
    if ("response" in parsed) return parsed.response

    const role = await updateRole(params.id, parsed.data, actor)
    return role ? ok(role, "Đã cập nhật role") : notFound("Không tìm thấy role")
  },
  { authorize: hasAdminAccess }
)

export const DELETE = withAuth<{ id: string }>(
  async (_request, { params, actor }) => {
    const removed = await deleteRole(params.id, actor)
    return removed ? ok(null, "Đã xóa role") : notFound("Không tìm thấy role")
  },
  { authorize: hasAdminAccess }
)
