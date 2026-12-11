import { getAdminDb } from "@/lib/firebase/admin"

import {
  ADMIN_ROLE_ID,
  isAdminIdentifier,
} from "@/lib/auth/permissions"

type UserAuthorization = {
  roles: string[]
  isAdmin: boolean
}

/**
 * Resolve the roles of a signed-in user.
 *
 * `email` must come from the verified Firebase ID token. Never grant admin
 * from the display name or the `users/{uid}` profile: users can edit both.
 */
export async function getUserAuthorization(
  uid: string,
  email?: string | null
): Promise<UserAuthorization> {
  if (isAdminIdentifier(email)) {
    return { roles: [ADMIN_ROLE_ID], isAdmin: true }
  }

  try {
    const assignmentsSnapshot = await getAdminDb()
      .collection("users_roles")
      .where("uid", "==", uid)
      .get()

    const roles = assignmentsSnapshot.docs
      .map((document) => document.data().roleId)
      .filter((roleId): roleId is string => typeof roleId === "string")

    return { roles, isAdmin: roles.includes(ADMIN_ROLE_ID) }
  } catch (error) {
    console.error("Failed to load user authorization from Firestore:", error)
    return { roles: [], isAdmin: false }
  }
}
