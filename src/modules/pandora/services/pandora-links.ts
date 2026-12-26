// SERVER ONLY — profiles as sent to a browser.
import type { SessionUser } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"

import { profileAccess } from "./pandora-case"
import {
  LIMITED_FIELDS,
  SUMMARY_FIELDS,
  isLimitedProfile,
  type Pandora,
} from "./types/pandora-types"

const pick = (record: Pandora, names: ReadonlySet<string>) =>
  Object.fromEntries(
    Object.entries(record).filter(([name]) => names.has(name))
  ) as Pandora

/**
 * Profiles as sent to a browser: locked ones only as a summary, or not at all;
 * photos only for users who may see them.
 */
export function toClientRecords(
  records: Pandora[],
  user: SessionUser
): Pandora[] {
  const canSeePhotos = hasAdminAccess(user)

  return records.flatMap((record) => {
    const { state, level, canDecide } = profileAccess(record, user)
    if (level === "none") return []
    const visible =
      level === "summary"
        ? pick(record, SUMMARY_FIELDS)
        : isLimitedProfile(record)
          ? pick(record, LIMITED_FIELDS)
          : record
    return {
      ...visible,
      loaiHoSo: record.loaiHoSo ?? "doi_tuong",
      tinhTrang: state ?? "",
      noiDungKhoa: level === "summary",
      coTheDuyet: canDecide,
      soHinhAnh: visible.hinhAnh?.length ?? 0,
      hinhAnh: canSeePhotos ? (visible.hinhAnh ?? []) : [],
    }
  })
}
