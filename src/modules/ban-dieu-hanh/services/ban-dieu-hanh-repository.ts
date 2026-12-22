// SERVER ONLY — used by src/app/api/ban-dieu-hanh/**.
import { createRepository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"

import { banDieuHanhMockData } from "./ban-dieu-hanh-mock-data"
import type { BanDieuHanh } from "./types/ban-dieu-hanh-types"

export const BAN_DIEU_HANH_COLLECTION = "ban_dieu_hanh"

export const banDieuHanhRepository = withUpdatedAt(
  withKhuPho(
    createRepository<BanDieuHanh>({
      collection: BAN_DIEU_HANH_COLLECTION,
      mockData: () => structuredClone(banDieuHanhMockData),
    })
  )
)

/** True when another (not deleted) record already has this citizen ID. */
export async function isCccdTaken(
  soCccd: string | null | undefined,
  ignoreId?: string
): Promise<boolean> {
  if (!soCccd) return false
  const same = await banDieuHanhRepository.list({ where: { soCccd } })
  return same.some((record) => record.id !== ignoreId)
}
