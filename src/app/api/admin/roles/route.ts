import { z } from "zod"

import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  createRole,
  listRoles,
} from "@/modules/users/services/role-repository"
import { roleFormSchema } from "@/modules/users/services/types/user-types"

const createSchema = roleFormSchema.extend({
  id: z.string().regex(/^role-[a-z0-9-]+$/, "Tên role không hợp lệ"),
})

export const GET = withAuth(async () => ok(await listRoles()), { authorize: hasAdminAccess })

export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, createSchema)
  if ("response" in parsed) return parsed.response

  const role = await createRole(parsed.data, actor)
  if (!role) return fail("Role này đã tồn tại", 409)
  return ok(role, "Đã thêm role", 201)
}, { authorize: hasAdminAccess })
