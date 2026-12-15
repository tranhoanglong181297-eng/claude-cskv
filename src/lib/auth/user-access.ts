import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin"

import {
  ADMIN_ROLE_ID,
  isAdminIdentifier,
} from "@/lib/auth/permissions"
import { ACCESS_CLAIM } from "@/lib/auth/access-claim"

type UserAuthorization = {
  roles: string[]
  isAdmin: boolean
}

async function getUserRoles(uid: string): Promise<string[]> {
  const snapshot = await getAdminDb()
    .collection("users_roles")
    .where("uid", "==", uid)
    .get()

  return snapshot.docs
    .map((document) => document.data().roleId)
    .filter((roleId): roleId is string => typeof roleId === "string")
}

/** Local development without Admin credentials (mock data only). */
function canSkipAccountCheck(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    !process.env.FIREBASE_ADMIN_PRIVATE_KEY &&
    !process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  )
}

/**
 * Decide whether an account may use the app, and with which roles.
 * Returns null when it may not: unknown, deleted, disabled, signed in before
 * its credentials were changed, or never granted access by an administrator.
 * Having a Firebase account is NOT enough.
 *
 * `uid` and `email` must come from a verified Firebase ID token. Never grant
 * access from the display name or the `users/{uid}` profile: users can edit
 * both.
 *
 * @param signedInAt when the user signed in to Firebase (ms since epoch)
 */
export async function getUserAuthorization(
  uid: string,
  email: string | null | undefined,
  signedInAt: number
): Promise<UserAuthorization | null> {
  const isSuperAdmin = isAdminIdentifier(email)

  if (canSkipAccountCheck()) {
    return { roles: isSuperAdmin ? [ADMIN_ROLE_ID] : [], isAdmin: isSuperAdmin }
  }

  try {
    const account = await getAdminAuth().getUser(uid)
    if (account.disabled) return null

    // Set by Firebase when the password is reset or sessions are revoked.
    const validAfter = Date.parse(account.tokensValidAfterTime ?? "")
    if (validAfter > signedInAt) return null

    if (isSuperAdmin) return { roles: [ADMIN_ROLE_ID], isAdmin: true }

    const roles = await getUserRoles(uid)
    if (roles.length === 0 && account.customClaims?.[ACCESS_CLAIM] !== true) {
      return null
    }

    return { roles, isAdmin: roles.includes(ADMIN_ROLE_ID) }
  } catch (error) {
    // Fail closed.
    console.error("Failed to check user access:", error)
    return null
  }
}
