// SERVER ONLY — who may see and decide on a case profile ("Người liên quan vụ
// việc"). Profiles of "Đối tượng" records are not affected.
import type { SessionUser } from "@/lib/api/route-helpers"
import {
  hasAdminAccess,
  hasPandoraApproverAccess,
} from "@/lib/auth/permissions"
import { todayInVietnam } from "@/modules/doi-tuong/services/management-expiry"

import {
  isCaseProfile,
  type Pandora,
  type TinhTrang,
} from "./types/pandora-types"

/** State on `today` (yyyy-mm-dd); null for a profile that is not about a case. */
export function caseState(record: Pandora, today: string): TinhTrang | null {
  if (!isCaseProfile(record)) return null
  if (record.trangThai === "da_dong") return "da_dong"
  // Anything but an explicit approval counts as not approved.
  if (record.trangThai !== "da_duyet") return "cho_duyet"
  // Without a review date it stays locked.
  return !record.ngayRaSoat || record.ngayRaSoat <= today
    ? "den_han"
    : "dang_mo"
}

/** Creators never decide on their own profile; an unknown creator blocks it. */
export const mayDecide = (record: Pandora, uid: string) =>
  Boolean(record.createdBy) && record.createdBy !== uid

/**
 * A profile that is waiting for a decision is readable only by those who can
 * decide; other admins and approvers get its summary, everyone else nothing.
 */
export function profileAccess(record: Pandora, user: SessionUser) {
  const state = caseState(record, todayInVietnam())
  const isApprover = hasPandoraApproverAccess(user)
  const canDecide =
    state !== null &&
    state !== "da_dong" &&
    isApprover &&
    mayDecide(record, user.id)

  const level: "full" | "summary" | "none" =
    state === null || state === "dang_mo" || canDecide
      ? "full"
      : isApprover || hasAdminAccess(user)
        ? "summary"
        : "none"
  return { state, level, canDecide }
}
