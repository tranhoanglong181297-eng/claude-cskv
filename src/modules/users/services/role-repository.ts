/**
 * Roles and user-role assignments (Admin SDK).
 * SERVER ONLY: browsers have no access to these collections.
 */
import { getAdminDb } from "@/lib/firebase/admin"
import { writeAuditLog, type Actor } from "@/lib/firebase/repository"

import type { Role, UserRole } from "./types/user-types"

const ROLES = "roles"
const USERS_ROLES = "users_roles"

const roles = () => getAdminDb().collection(ROLES)
const usersRoles = () => getAdminDb().collection(USERS_ROLES)
const assignmentId = (uid: string, roleId: string) => `ur-${uid}-${roleId}`

function audit(
  actor: Actor,
  collection: string,
  docId: string,
  action: "create" | "update" | "delete" | "seed",
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
) {
  return writeAuditLog({
    collection,
    docId,
    action,
    before,
    after,
    userId: actor.uid,
    userEmail: actor.email ?? null,
  })
}

export async function listRoles(): Promise<Role[]> {
  const snapshot = await roles().get()
  return snapshot.docs.map((doc) => ({ ...(doc.data() as Role), id: doc.id }))
}

/** Returns null if a role with the same id already exists. */
export async function createRole(
  input: Pick<Role, "id" | "name" | "description">,
  actor: Actor
): Promise<Role | null> {
  const ref = roles().doc(input.id)
  if ((await ref.get()).exists) return null

  const now = new Date().toISOString()
  const role: Role = { ...input, createdAt: now, updatedAt: now }
  await ref.create(role)
  await audit(actor, ROLES, role.id, "create", null, role)
  return role
}

export async function updateRole(
  id: string,
  patch: Pick<Role, "name" | "description">,
  actor: Actor
): Promise<Role | null> {
  const ref = roles().doc(id)
  const before = (await ref.get()).data() as Role | undefined
  if (!before) return null

  const after: Role = {
    ...before,
    ...patch,
    id,
    updatedAt: new Date().toISOString(),
  }
  await ref.set(after)
  await audit(actor, ROLES, id, "update", before, after)
  return after
}

/** Delete a role together with every assignment that refers to it. */
export async function deleteRole(id: string, actor: Actor): Promise<boolean> {
  const ref = roles().doc(id)
  const before = (await ref.get()).data()
  if (!before) return false

  const assignments = await usersRoles().where("roleId", "==", id).get()
  const batch = getAdminDb().batch()
  assignments.docs.forEach((doc) => batch.delete(doc.ref))
  batch.delete(ref)
  await batch.commit()
  await audit(actor, ROLES, id, "delete", before, null)
  return true
}

export async function seedRoles(items: Role[], actor: Actor): Promise<number> {
  const batch = getAdminDb().batch()
  items.forEach((role) => batch.set(roles().doc(role.id), role, { merge: true }))
  await batch.commit()
  await audit(actor, ROLES, "*", "seed", null, { count: items.length })
  return items.length
}

export async function listUserRoles(uid?: string): Promise<UserRole[]> {
  const query = uid ? usersRoles().where("uid", "==", uid) : usersRoles()
  const snapshot = await query.get()
  return snapshot.docs.map((doc) => ({
    ...(doc.data() as UserRole),
    id: doc.id,
  }))
}

/** Replace the whole role set of a user. */
export async function setRolesForUser(
  uid: string,
  roleIds: string[],
  actor: Actor
): Promise<void> {
  const current = await listUserRoles(uid)
  const before = current.map((item) => item.roleId)
  const target = new Set(roleIds)
  const batch = getAdminDb().batch()

  current
    .filter((item) => !target.has(item.roleId))
    .forEach((item) => batch.delete(usersRoles().doc(item.id)))

  target.forEach((roleId) => {
    if (before.includes(roleId)) return
    const id = assignmentId(uid, roleId)
    batch.set(usersRoles().doc(id), {
      id,
      uid,
      roleId,
      createdAt: new Date().toISOString(),
    })
  })

  await batch.commit()
  await audit(
    actor,
    USERS_ROLES,
    uid,
    "update",
    { roleIds: before },
    { roleIds: [...target] }
  )
}
