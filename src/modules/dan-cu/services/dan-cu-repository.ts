// SERVER ONLY — used by src/app/api/dan-cu/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"

import { danCuMockData } from "./dan-cu-mock-data"
import type { DanCu, DanCuInput } from "./types/dan-cu-types"

export const DAN_CU_COLLECTION = "thong_ke_dan_cu"

export const danCuRepository = createRepository<DanCu>({
  collection: DAN_CU_COLLECTION,
  mockData: () => structuredClone(danCuMockData),
})

/** True when the tổ already has figures for that month. */
export async function isPeriodTaken(
  input: DanCuInput,
  ignoreId?: string
): Promise<boolean> {
  const sameGroup = await danCuRepository.list({
    where: { toDanPho: input.toDanPho },
  })
  return sameGroup.some(
    (record) =>
      record.id !== ignoreId &&
      record.thang === input.thang &&
      record.nam === input.nam
  )
}
