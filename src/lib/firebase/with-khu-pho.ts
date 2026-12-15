// SERVER ONLY.
import { DEFAULT_KHU_PHO, type KhuPho } from "@/config/khu-pho"
import type { BaseRecord, Repository } from "@/lib/firebase/repository"

/**
 * Records saved before `khuPho` existed are read as the default neighborhood,
 * so that totals stay correct even before the migration has run.
 */
export function withKhuPho<T extends BaseRecord & { khuPho: KhuPho }>(
  repository: Repository<T>
): Repository<T> {
  const fill = (record: T): T =>
    record.khuPho ? record : { ...record, khuPho: DEFAULT_KHU_PHO }

  return {
    ...repository,
    list: async (options) => (await repository.list(options)).map(fill),
    getById: async (id) => {
      const record = await repository.getById(id)
      return record ? fill(record) : null
    },
  }
}
