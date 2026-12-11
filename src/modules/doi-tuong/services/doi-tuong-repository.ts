// SERVER ONLY — used by src/app/api/doi-tuong/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"

import { doiTuongMockData } from "./doi-tuong-mock-data"
import type { DoiTuong, DoiTuongInput } from "./types/doi-tuong-types"

export const DOI_TUONG_COLLECTION = "doi_tuong"

export const doiTuongRepository = createRepository<DoiTuong>({
  collection: DOI_TUONG_COLLECTION,
  mockData: () => structuredClone(doiTuongMockData),
})

/**
 * True when another record already manages the same person (CCCD) under the
 * same type.
 */
export async function isAlreadyManaged(
  input: DoiTuongInput,
  ignoreId?: string
): Promise<boolean> {
  if (input.tinhTrang !== "dang_quan_ly") return false
  const sameCccd = await doiTuongRepository.list({
    where: { soCccd: input.soCccd },
  })
  return sameCccd.some(
    (record) =>
      record.id !== ignoreId &&
      record.loai === input.loai &&
      record.tinhTrang === "dang_quan_ly"
  )
}
