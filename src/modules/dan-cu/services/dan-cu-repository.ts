// SERVER ONLY — used by src/app/api/dan-cu/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"

import { danCuMockData } from "./dan-cu-mock-data"
import { todayInVietnam } from "./dan-cu-periods"
import type { DanCu } from "./types/dan-cu-types"

export const DAN_CU_COLLECTION = "thong_ke_dan_cu"

export const danCuRepository = withKhuPho(
  createRepository<DanCu>({
    collection: DAN_CU_COLLECTION,
    mockData: () => structuredClone(danCuMockData),
  })
)

/** One neighborhood has at most one record per day. No date = today. */
export const danCuKey = (record: { khuPho: string; ngayCapNhat?: string }) =>
  `${record.khuPho}:${record.ngayCapNhat ?? todayInVietnam()}`

/** The record that neighborhood already has for today, other than `ignoreId`. */
export async function findTodayRecord(
  khuPho: string,
  ignoreId?: string
): Promise<DanCu | undefined> {
  const key = danCuKey({ khuPho })
  // Filtered here, not in the query: old records may have no khuPho.
  return (await danCuRepository.list()).find(
    (record) => record.id !== ignoreId && danCuKey(record) === key
  )
}

/**
 * True when seeding would duplicate a day: a record that is not part of the
 * sample data already covers a sample date of the same neighborhood.
 */
export async function isSeedBlocked(): Promise<boolean> {
  const sampleIds = new Set(danCuMockData.map((sample) => sample.id))
  const sampleKeys = new Set(danCuMockData.map(danCuKey))
  const records = await danCuRepository.list()
  return records.some(
    (record) => !sampleIds.has(record.id) && sampleKeys.has(danCuKey(record))
  )
}
