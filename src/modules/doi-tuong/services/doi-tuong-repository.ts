// SERVER ONLY — used by src/app/api/doi-tuong/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"

import { doiTuongMockData } from "./doi-tuong-mock-data"
import type { DoiTuong, DoiTuongInput } from "./types/doi-tuong-types"

export const DOI_TUONG_COLLECTION = "doi_tuong"

export const doiTuongRepository = withKhuPho(
  createRepository<DoiTuong>({
    collection: DOI_TUONG_COLLECTION,
    mockData: () => structuredClone(doiTuongMockData),
  })
)

/**
 * True when another record already manages the same person (CCCD) under the
 * same type.
 */
export async function isAlreadyManaged(
  input: DoiTuongInput,
  ignoreId?: string
): Promise<boolean> {
  // Without a CCCD there is nothing to match the person on.
  if (!input.soCccd) return false
  const sameCccd = await doiTuongRepository.list({
    where: { soCccd: input.soCccd },
  })
  return sameCccd.some(
    (record) => record.id !== ignoreId && record.loai === input.loai
  )
}

/** A location is a pair: one coordinate without the other is meaningless. */
export function hasHalfLocation({ viDo, kinhDo }: DoiTuongInput): boolean {
  return (viDo == null) !== (kinhDo == null)
}

/** Remove the home location, for users who are not allowed to see it. */
export function withoutLocation(record: DoiTuong): DoiTuong {
  const copy = { ...record }
  delete copy.viDo
  delete copy.kinhDo
  return copy
}
