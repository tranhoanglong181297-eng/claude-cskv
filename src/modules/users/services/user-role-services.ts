import { api } from "@/lib/api/client"

import type { UserRole } from "./types/user-types"

const BASE_URL = "/api/admin/user-roles"
const userUrl = (uid: string) => `${BASE_URL}/${encodeURIComponent(uid)}`

export async function getUserRoles(): Promise<UserRole[]> {
  return (await api.get<UserRole[]>(BASE_URL)).data
}

export async function getRolesForUser(uid: string): Promise<UserRole[]> {
  return (await api.get<UserRole[]>(userUrl(uid))).data
}

/** Replace the entire role set for a user (used by the assign-roles dialog). */
export async function setRolesForUser(
  uid: string,
  roleIds: string[]
): Promise<void> {
  await api.patch(userUrl(uid), { roleIds })
}
