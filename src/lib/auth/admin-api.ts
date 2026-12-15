import { NextResponse } from "next/server"

import { auth } from "@/auth"
import { hasAdminAccess, isAdminIdentifier } from "@/lib/auth/permissions"
import { writeAuditLog, type AuditAction } from "@/lib/firebase/repository"

export async function getAdminApiErrorResponse(
  headers: HeadersInit
): Promise<NextResponse | null> {
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Bạn cần đăng nhập để tiếp tục" },
      { status: 401, headers }
    )
  }

  if (!hasAdminAccess(session.user)) {
    return NextResponse.json(
      { success: false, message: "Bạn không có quyền quản trị" },
      { status: 403, headers }
    )
  }

  return null
}

/**
 * Why the signed-in admin may not change this account, or null if they may.
 * The ADMIN_EMAIL account is changed only by its owner and cannot be deleted;
 * nobody can delete or disable the account they are signed in with.
 */
export async function getProtectedAccountError(
  target: { uid: string; email?: string | null },
  change: { remove?: boolean; disable?: boolean }
): Promise<string | null> {
  const session = await auth()
  const isSelf = session?.user?.id === target.uid

  if (isAdminIdentifier(target.email)) {
    if (change.remove) return "Không thể xóa tài khoản quản trị chính"
    if (!isSelf) {
      return "Chỉ chủ tài khoản quản trị chính được sửa tài khoản này"
    }
  }
  if (isSelf && change.remove) return "Bạn không thể xóa tài khoản của chính mình"
  if (isSelf && change.disable) return "Bạn không thể tự khóa tài khoản của mình"
  return null
}

/** Record an account change. Never pass a password in `details`. */
export async function auditUserChange(
  action: AuditAction,
  uid: string,
  details: Record<string, unknown>
): Promise<void> {
  const session = await auth()
  await writeAuditLog({
    collection: "users",
    docId: uid,
    action,
    before: null,
    after: details,
    userId: session?.user?.id ?? "unknown",
    userEmail: session?.user?.email ?? null,
  })
}
