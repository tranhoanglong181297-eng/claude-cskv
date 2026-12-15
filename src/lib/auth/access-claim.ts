import { getAdminAuth } from "@/lib/firebase/admin"

/**
 * Firebase custom claim marking an account created or approved by an
 * administrator. Only the Admin SDK can set it.
 * Keep in sync with scripts/migrations/grant-access.mjs.
 */
export const ACCESS_CLAIM = "cskv"

/** Server only. Allow this account to sign in, keeping its other claims. */
export async function grantAccess(uid: string): Promise<void> {
  const auth = getAdminAuth()
  const { customClaims } = await auth.getUser(uid)
  await auth.setCustomUserClaims(uid, { ...customClaims, [ACCESS_CLAIM]: true })
}
