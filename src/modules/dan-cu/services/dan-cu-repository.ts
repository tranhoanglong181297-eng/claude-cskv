// SERVER ONLY — used by src/app/api/dan-cu/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"

import { danCuMockData } from "./dan-cu-mock-data"
import { periodKey } from "./dan-cu-periods"
import type { DanCu, DanCuInput } from "./types/dan-cu-types"

export const DAN_CU_COLLECTION = "thong_ke_dan_cu"

export const danCuRepository = createRepository<DanCu>({
  collection: DAN_CU_COLLECTION,
  mockData: () => structuredClone(danCuMockData),
})

/** True when that month already has figures. */
export async function isPeriodTaken(
  input: DanCuInput,
  ignoreId?: string
): Promise<boolean> {
  const samePeriod = await danCuRepository.list({
    where: { thang: input.thang, nam: input.nam },
  })
  return samePeriod.some((record) => record.id !== ignoreId)
}

/**
 * True when seeding would duplicate a period: a record that is not part of the
 * sample data already covers one of the sample months.
 */
export async function isSeedBlocked(): Promise<boolean> {
  const sampleIds = new Set(danCuMockData.map((sample) => sample.id))
  const samplePeriods = new Set(danCuMockData.map(periodKey))
  const records = await danCuRepository.list()
  return records.some(
    (record) =>
      !sampleIds.has(record.id) && samplePeriods.has(periodKey(record))
  )
}
