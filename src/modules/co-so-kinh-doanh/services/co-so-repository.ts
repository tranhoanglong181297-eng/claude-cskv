// SERVER ONLY — used by src/app/api/co-so-kinh-doanh/** and dashboard stats.
import { createRepository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"

import { coSoMockData } from "./co-so-mock-data"
import { withLoaiHinh, type CoSo } from "./types/co-so-types"

export const CO_SO_COLLECTION = "co_so_kinh_doanh"

const repository = withKhuPho(
  createRepository<CoSo>({
    collection: CO_SO_COLLECTION,
    mockData: () => structuredClone(coSoMockData),
  })
)

// Records read from storage may predate loaiHinh.
export const coSoRepository: typeof repository = {
  ...repository,
  list: async (options) => (await repository.list(options)).map(withLoaiHinh),
  getById: async (id) => {
    const record = await repository.getById(id)
    return record ? withLoaiHinh(record) : null
  },
}
