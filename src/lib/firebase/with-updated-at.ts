// SERVER ONLY.
import { isDeepStrictEqual } from "node:util"

import type { BaseRecord, Repository } from "@/lib/firebase/repository"

/** A missing value, null, "" and [] all mean "not filled in". */
const normalize = (value: unknown) =>
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0)
    ? undefined
    : value

/**
 * Keeps `updatedAt` meaningful for records that show it to users: an update
 * that changes nothing is not written, and a record without the field is read
 * with its creation time.
 */
export function withUpdatedAt<T extends BaseRecord>(
  repository: Repository<T>
): Repository<T> {
  const fill = (record: T): T =>
    record.updatedAt ? record : { ...record, updatedAt: record.createdAt }

  return {
    ...repository,
    list: async (options) => (await repository.list(options)).map(fill),
    getById: async (id) => {
      const record = await repository.getById(id)
      return record ? fill(record) : null
    },
    update: async (id, patch, actor) => {
      const existing = await repository.getById(id)
      if (!existing) return null
      const current = existing as Record<string, unknown>
      // `undefined` in a patch is never written by the repository.
      const changed = Object.entries(patch).some(
        ([key, value]) =>
          value !== undefined &&
          !isDeepStrictEqual(normalize(value), normalize(current[key]))
      )
      return changed ? repository.update(id, patch, actor) : fill(existing)
    },
  }
}
