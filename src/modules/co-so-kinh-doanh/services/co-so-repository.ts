// SERVER ONLY — used by src/app/api/co-so-kinh-doanh/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"

import { coSoMockData } from "./co-so-mock-data"
import type { CoSo } from "./types/co-so-types"

export const CO_SO_COLLECTION = "co_so_kinh_doanh"

export const coSoRepository = createRepository<CoSo>({
  collection: CO_SO_COLLECTION,
  mockData: () => structuredClone(coSoMockData),
})
