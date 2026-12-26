// SERVER ONLY — used by src/app/api/pandora/**.
import { randomUUID } from "node:crypto"

import { createRepository, type Actor } from "@/lib/firebase/repository"
import { withAuthorNames } from "@/lib/firebase/with-author-names"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"
import { todayInVietnam } from "@/modules/doi-tuong/services/management-expiry"

import { caseState, mayDecide } from "./pandora-case"
import { pandoraMockData } from "./pandora-mock-data"
import type { DienBien, Pandora, QuyetDinh } from "./types/pandora-types"

export const pandoraRepository = withUpdatedAt(
  withAuthorNames(
    // No withKhuPho: a missing neighborhood must not be saved as the default.
    createRepository<Pandora>({
      collection: "pandora",
      mockData: () => structuredClone(pandoraMockData),
    })
  )
)

/** A saved entry keeps its author; a new one gets the current account. */
export function withEntryAuthors(
  items: DienBien[] | undefined,
  saved: DienBien[] | undefined,
  actor: Actor
): DienBien[] {
  return (items ?? []).map((item) => {
    const before = item.id
      ? saved?.find((entry) => entry.id === item.id)
      : undefined
    return {
      ...item,
      id: before?.id ?? randomUUID(),
      nguoiNhap: before?.nguoiNhap ?? actor.email ?? actor.uid,
    }
  })
}

export class DecisionError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Input field the message belongs to. */
    readonly field?: string
  ) {
    super(message)
  }
}

const AUDIT_ACTION = {
  duyet: "approve",
  gia_han: "extend",
  dong: "close",
} as const

/**
 * Approve, extend or close a case profile. The caller has checked the approver
 * role; everything else is checked on the stored record, atomically. The
 * decision is also kept on the profile itself, in the same write.
 */
export function decideProfile(id: string, decision: QuyetDinh, actor: Actor) {
  return pandoraRepository.updateWith(
    id,
    (before) => {
      const now = new Date()
      const today = todayInVietnam(now)
      const state = caseState(before, today)
      if (!state) {
        throw new DecisionError("Hồ sơ này không thuộc diện phê duyệt", 409)
      }
      if (!mayDecide(before, actor.uid)) {
        throw new DecisionError(
          "Người tạo hồ sơ không được tự phê duyệt, gia hạn hoặc đóng hồ sơ",
          403
        )
      }
      if (state === "da_dong") throw new DecisionError("Hồ sơ đã đóng", 409)
      if (decision.hanhDong === "duyet" && state !== "cho_duyet") {
        throw new DecisionError("Hồ sơ đã được phê duyệt", 409)
      }
      if (decision.hanhDong === "gia_han") {
        if (state !== "den_han") {
          throw new DecisionError("Hồ sơ chưa đến hạn rà soát", 409)
        }
        if (decision.ngayRaSoat <= today) {
          throw new DecisionError(
            "Ngày rà soát mới phải sau hôm nay",
            400,
            "ngayRaSoat"
          )
        }
      }

      const nguoi = actor.email ?? actor.uid
      const ngayRaSoat =
        decision.hanhDong === "gia_han"
          ? decision.ngayRaSoat
          : (before.ngayRaSoat ?? "")
      return {
        trangThai: decision.hanhDong === "dong" ? "da_dong" : "da_duyet",
        ngayRaSoat: ngayRaSoat || undefined,
        nguoiCapNhat: nguoi,
        lichSu: [
          ...(before.lichSu ?? []),
          {
            hanhDong: decision.hanhDong,
            nguoi,
            luc: now.toISOString(),
            lyDo: decision.hanhDong === "duyet" ? "" : decision.lyDo,
            ngayRaSoat,
          },
        ],
      }
    },
    actor,
    AUDIT_ACTION[decision.hanhDong]
  )
}
