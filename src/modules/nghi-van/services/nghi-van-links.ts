// SERVER ONLY — the links between entries and "Đối tượng" records. Entries only
// reference them; nothing here ever writes to "doi_tuong".
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

import type { LienQuan, NghiVan } from "./types/nghi-van-types"

async function subjectNames() {
  const subjects = await doiTuongRepository.list()
  return new Map(subjects.map((subject) => [subject.id, subject.hoTen]))
}

/**
 * The related people to save: every link gets the subject's current name.
 * A link to a missing subject is kept only if the entry already had it.
 * Returns null when a new link points to nothing.
 */
export async function resolveLinks(
  items: LienQuan[],
  saved: LienQuan[] = []
): Promise<LienQuan[] | null> {
  const names = items.some((i) => i.doiTuongId)
    ? await subjectNames()
    : new Map<string, string>()
  const result: LienQuan[] = []
  const seen = new Set<string>()
  for (const item of items) {
    const { doiTuongId } = item
    if (!doiTuongId) {
      result.push({ doiTuongId: "", ten: item.ten })
      continue
    }
    if (seen.has(doiTuongId)) continue
    seen.add(doiTuongId)
    const ten =
      names.get(doiTuongId) ??
      saved.find((link) => link.doiTuongId === doiTuongId)?.ten
    if (ten === undefined) return null
    result.push({ doiTuongId, ten })
  }
  return result
}

/**
 * Entries as sent to a browser: current subject names, deleted subjects marked,
 * and photos removed for users who may not see them.
 */
export async function toClientRecords(
  records: NghiVan[],
  canSeePhotos: boolean
): Promise<NghiVan[]> {
  const names = await subjectNames()
  return records.map((record) => ({
    ...record,
    lienQuan: (record.lienQuan ?? []).map((link) => {
      if (!link.doiTuongId) return link
      const ten = names.get(link.doiTuongId)
      return ten === undefined ? { ...link, daXoa: "1" } : { ...link, ten }
    }),
    soHinhAnh: record.hinhAnh?.length ?? 0,
    hinhAnh: canSeePhotos ? (record.hinhAnh ?? []) : [],
  }))
}
