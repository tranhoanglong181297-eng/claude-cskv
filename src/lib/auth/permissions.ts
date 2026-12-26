export const ADMIN_ROLE_ID = "role-admin"
/**
 * Super-admin email, read from the server-only env var ADMIN_EMAIL.
 * If it is not set there is NO implicit admin (only role-based admins).
 * On the client this is always undefined; the client relies on the
 * `isAdmin` flag computed on the server and stored in the session.
 */
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase() || undefined
export const DOCUMENT_MANAGER_ROLE_ID = "role-document-manager"
/** Id of the role an admin creates under the name "Người duyệt Pandora". */
export const PANDORA_APPROVER_ROLE_ID = "role-nguoi-duyet-pandora"

type AdminAccessUser = {
  email?: string | null
  roles?: string[]
  isAdmin?: boolean
}

export function isAdminIdentifier(value?: string | null): boolean {
  if (!ADMIN_EMAIL || !value) return false
  return value.trim().toLowerCase() === ADMIN_EMAIL
}

export function hasAdminAccess(user?: AdminAccessUser | null): boolean {
  return Boolean(
    user?.isAdmin ||
    isAdminIdentifier(user?.email) ||
    user?.roles?.includes(ADMIN_ROLE_ID)
  )
}

/**
 * Document Managers can create / update / delete documents.
 * Admins implicitly have this capability.
 */
export function hasDocumentManagerAccess(
  user?: AdminAccessUser | null
): boolean {
  return Boolean(
    hasAdminAccess(user) || user?.roles?.includes(DOCUMENT_MANAGER_ROLE_ID)
  )
}

/**
 * Approvers decide on the case profiles of "Pandora". Admins do NOT have this
 * capability implicitly: they create the profiles, so the role is separate.
 */
export function hasPandoraApproverAccess(
  user?: AdminAccessUser | null
): boolean {
  return Boolean(user?.roles?.includes(PANDORA_APPROVER_ROLE_ID))
}
