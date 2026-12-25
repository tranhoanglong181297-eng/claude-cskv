// SERVER ONLY — personal records: every read and write is limited to one owner.
import {
  createRepository,
  type Repository,
  type WritableData,
} from "@/lib/firebase/repository"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"

import type { OwnedRecord } from "./types/field-schemas"

/**
 * Returns `(uid) => repository`. There is no way to reach the collection
 * without naming the owner; a record of someone else is "not found".
 */
export function createOwnedRepository<T extends OwnedRecord>(
  collection: string
) {
  const base = createRepository<T>({
    collection,
    mockData: () => [],
    privateContent: true,
  })

  return (uid: string): Repository<T> => {
    const own = (data: WritableData<T>) => ({ ...data, ownerUid: uid })
    const getById: Repository<T>["getById"] = async (id) => {
      const record = await base.getById(id)
      return record?.ownerUid === uid ? record : null
    }
    return withUpdatedAt({
      collection,
      getById,
      list: (options) =>
        base.list({ ...options, where: { ...options?.where, ownerUid: uid } }),
      create: (data, actor) => base.create(own(data), actor),
      createMany: (items, actor) => base.createMany(items.map(own), actor),
      update: async (id, patch, actor) =>
        (await getById(id))
          ? base.update(id, { ...patch, ownerUid: uid }, actor)
          : null,
      updateWith: async (id, compute, actor) =>
        (await getById(id))
          ? base.updateWith(
              id,
              (before) => ({ ...compute(before), ownerUid: uid }),
              actor
            )
          : null,
      remove: async (id, actor) =>
        (await getById(id)) ? base.remove(id, actor) : false,
    })
  }
}

const globalForQueue = globalThis as typeof globalThis & {
  __cskvOwnerQueue?: Map<string, Promise<unknown>>
}
const queue = () => (globalForQueue.__cskvOwnerQueue ??= new Map())

/**
 * Run one user's check-then-write steps one after the other (a double click
 * must not create the same year twice).
 */
export async function oneAtATime<R>(
  uid: string,
  run: () => Promise<R>
): Promise<R> {
  const previous = queue().get(uid) ?? Promise.resolve()
  const current = previous.then(run, run)
  queue().set(uid, current)
  try {
    return await current
  } finally {
    if (queue().get(uid) === current) queue().delete(uid)
  }
}
