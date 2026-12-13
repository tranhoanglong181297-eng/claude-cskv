import { z } from "zod"

import { ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  listUserRoles,
  setRolesForUser,
} from "@/modules/users/services/role-repository"

const bodySchema = z.object({
  roleIds: z.array(z.string().regex(/^role-[a-z0-9-]+$/)).max(50),
})

export const GET = withAuth<{ uid: string }>(
  async (_request, { params }) => ok(await listUserRoles(params.uid)),
  { authorize: hasAdminAccess }
)

export const PATCH = withAuth<{ uid: string }>(
  async (request, { params, actor }) => {
    const parsed = await parseBody(request, bodySchema)
    if ("response" in parsed) return parsed.response

    await setRolesForUser(params.uid, parsed.data.roleIds, actor)
    return ok(null, "Đã cập nhật role")
  },
  { authorize: hasAdminAccess }
)
