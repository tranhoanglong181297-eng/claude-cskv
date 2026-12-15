// SERVER ONLY — used by src/app/api/dan-cu/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"

import { danCuMockData } from "./dan-cu-mock-data"
import { periodKey } from "./dan-cu-periods"
import type { DanCu, DanCuInput } from "./types/dan-cu-types"

export const DAN_CU_COLLECTION = "thong_ke_dan_cu"

export const danCuRepository = withKhuPho(
  createRepository<DanCu>({
    collection: DAN_CU_COLLECTION,
    mockData: () => structuredClone(danCuMockData),
  })
)

/** One neighborhood has at most one record per month. */
export const danCuKey = (
  record: Pick<DanCu, "khuPho" | "thang" | "nam">
) => `${record.khuPho}:${periodKey(record)}`

/** True when that neighborhood already has figures for that month. */
export async function isPeriodTaken(
  input: DanCuInput,
  ignoreId?: string
): Promise<boolean> {
  const samePeriod = await danCuRepository.list({
    where: { thang: input.thang, nam: input.nam },
  })
  // Filtered here, not in the query: unmigrated records have no khuPho.
  return samePeriod.some(
    (record) => record.id !== ignoreId && record.khuPho === input.khuPho
  )
}

/**
 * True when seeding would duplicate a period: a record that is not part of the
 * sample data already covers a sample month of the same neighborhood.
 */
export async function isSeedBlocked(): Promise<boolean> {
  const sampleIds = new Set(danCuMockData.map((sample) => sample.id))
  const samplePeriods = new Set(danCuMockData.map(danCuKey))
  const records = await danCuRepository.list()
  return records.some(
    (record) =>
      !sampleIds.has(record.id) && samplePeriods.has(danCuKey(record))
  )
}
