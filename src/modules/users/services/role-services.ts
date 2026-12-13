import { api } from "@/lib/api/client"

import type { Role } from "./types/user-types"

const BASE_URL = "/api/admin/roles"

export async function getRoles(): Promise<Role[]> {
  return (await api.get<Role[]>(BASE_URL)).data
}

export async function createRole(role: Role): Promise<Role> {
  return (await api.post<Role>(BASE_URL, role)).data
}

export async function updateRole(role: Role): Promise<Role> {
  const url = `${BASE_URL}/${encodeURIComponent(role.id)}`
  return (await api.patch<Role>(url, role)).data
}

export async function deleteRole(roleId: string): Promise<void> {
  await api.delete(`${BASE_URL}/${encodeURIComponent(roleId)}`)
}

export async function seedRoles(): Promise<void> {
  await api.post(`${BASE_URL}/seed`)
}

/**
 * Generate a stable role id from a role name.
 * e.g. "Super Admin" -> "role-super-admin"
 */
export function generateRoleId(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
  return `role-${slug}`
}
