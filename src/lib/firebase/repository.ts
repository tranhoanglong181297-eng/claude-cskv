/**
 * Server-side data repository (Firebase Admin SDK) with a built-in MOCK mode.
 *
 * - FIRESTORE mode: reads/writes Firestore through the Admin SDK.
 *   Used when Admin credentials exist (see lib/firebase/admin.ts) or when
 *   DATA_MOCK_MODE="false" (e.g. on Google Cloud with ADC).
 * - MOCK mode: keeps data in server memory, initialised from each
 *   collection's mock data. Changes survive page reloads but are lost when the dev server
 *   restarts. Used when no Admin credentials are configured or when
 *   DATA_MOCK_MODE="true".
 *
 * Every write records createdAt/updatedAt/createdBy/updatedBy, deletes are
 * soft (isDeleted=true) and every create/update/delete is written to the
 * `audit_logs` collection.
 *
 * SERVER ONLY: import this from API routes / server code, never from a
 * "use client" component.
 */
import { randomUUID } from "node:crypto"

import { FieldValue, Timestamp } from "firebase-admin/firestore"

import { getAdminDb } from "@/lib/firebase/admin"

// =====================================================
// Types
// =====================================================

export type DataMode = "firestore" | "mock"

/** Who performs a write (taken from the NextAuth session). */
export type Actor = {
  uid: string
  email?: string | null
}

/** Fields managed by the repository on every record. */
export type BaseRecord = {
  id: string
  createdAt?: string
  updatedAt?: string
  createdBy?: string
  updatedBy?: string
  isDeleted?: boolean
  deletedAt?: string
  deletedBy?: string
}

export type SystemField = keyof BaseRecord

/** Data a caller may write: everything except the managed fields. */
export type WritableData<T extends BaseRecord> = Omit<T, SystemField>

/** "seed" is no longer written; older audit logs still contain it. */
export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "seed"
  | "unlock_failed"
  /** Decisions on a record (see updateWith). */
  | "approve"
  | "extend"
  | "close"

export type AuditLog = {
  id: string
  collection: string
  docId: string
  action: AuditAction
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  userId: string
  userEmail: string | null
  at: string
}

export type ListOptions = {
  /** Equality filters, e.g. { khuPhoId: "kp-1" }. */
  where?: Record<string, string | number | boolean>
  /** Include soft-deleted records. Default false. */
  includeDeleted?: boolean
}

export type Repository<T extends BaseRecord> = {
  collection: string
  list(options?: ListOptions): Promise<T[]>
  getById(id: string): Promise<T | null>
  create(data: WritableData<T>, actor: Actor): Promise<T>
  /**
   * Create several records in one atomic write. At most CREATE_MANY_LIMIT.
   * Returns how many were written.
   */
  createMany(items: WritableData<T>[], actor: Actor): Promise<number>
  update(
    id: string,
    patch: Partial<WritableData<T>>,
    actor: Actor
  ): Promise<T | null>
  /**
   * Atomic read-modify-write: `compute` sees the stored record and returns the
   * patch to write, so two concurrent calls never act on the same state.
   * `compute` may throw to abort; the error is passed on unchanged.
   * Returns null if the record does not exist. `action` is what the audit log
   * calls the change (default "update").
   */
  updateWith(
    id: string,
    compute: (before: T) => Partial<WritableData<T>>,
    actor: Actor,
    action?: AuditAction
  ): Promise<T | null>
  /** Soft delete. Returns false if the record does not exist. */
  remove(id: string, actor: Actor): Promise<boolean>
}

export const AUDIT_LOGS_COLLECTION = "audit_logs"

/** Firestore allows at most 500 writes per batch. */
export const CREATE_MANY_LIMIT = 500

// =====================================================
// Mode detection
// =====================================================

export function getDataMode(): DataMode {
  const flag = process.env.DATA_MOCK_MODE?.trim().toLowerCase()
  if (flag === "true") return "mock"
  if (flag === "false") return "firestore"

  const hasSplitCredentials = Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
      process.env.FIREBASE_ADMIN_PRIVATE_KEY
  )
  const hasJsonCredentials = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)

  return hasSplitCredentials || hasJsonCredentials ? "firestore" : "mock"
}

export function isMockDataMode(): boolean {
  return getDataMode() === "mock"
}

// =====================================================
// Helpers
// =====================================================

const nowIso = () => new Date().toISOString()

/** Recursively convert Firestore Timestamps to ISO strings. */
function serialize(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(serialize)
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        serialize(v),
      ])
    )
  }
  return value
}

/** Drop managed fields from caller data so they cannot be spoofed. */
function stripSystemFields<T extends Record<string, unknown>>(data: T) {
  const copy: Record<string, unknown> = { ...data }
  for (const key of [
    "id",
    "createdAt",
    "updatedAt",
    "createdBy",
    "updatedBy",
    "isDeleted",
    "deletedAt",
    "deletedBy",
  ]) {
    delete copy[key]
  }
  // Firestore rejects `undefined` values.
  for (const [key, value] of Object.entries(copy)) {
    if (value === undefined) delete copy[key]
  }
  return copy
}

function sortNewestFirst<T extends BaseRecord>(records: T[]): T[] {
  return [...records].sort((a, b) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
  )
}

function matchesWhere(
  record: Record<string, unknown>,
  where?: ListOptions["where"]
) {
  if (!where) return true
  return Object.entries(where).every(([key, value]) => record[key] === value)
}

// =====================================================
// Mock store (kept on globalThis so it survives hot reloads)
// =====================================================

type MockStore = {
  collections: Map<string, Map<string, Record<string, unknown>>>
  auditLogs: AuditLog[]
}

const globalForMock = globalThis as typeof globalThis & {
  __cskvMockStore?: MockStore
}

function getMockStore(): MockStore {
  if (!globalForMock.__cskvMockStore) {
    globalForMock.__cskvMockStore = { collections: new Map(), auditLogs: [] }
  }
  return globalForMock.__cskvMockStore
}

function getMockCollection(
  name: string,
  initial: () => Record<string, unknown>[]
): Map<string, Record<string, unknown>> {
  const store = getMockStore()
  let collection = store.collections.get(name)
  if (!collection) {
    collection = new Map(
      initial().map((item) => {
        const id = String(item.id ?? randomUUID())
        return [
          id,
          {
            ...item,
            id,
            createdAt: (item.createdAt as string | undefined) ?? nowIso(),
            isDeleted: false,
          },
        ]
      })
    )
    store.collections.set(name, collection)
  }
  return collection
}

// =====================================================
// Audit log
// =====================================================

export async function writeAuditLog(
  entry: Omit<AuditLog, "id" | "at">
): Promise<void> {
  const log: AuditLog = { ...entry, id: randomUUID(), at: nowIso() }

  if (isMockDataMode()) {
    getMockStore().auditLogs.unshift(log)
    return
  }

  try {
    await getAdminDb()
      .collection(AUDIT_LOGS_COLLECTION)
      .doc(log.id)
      .set({ ...log, at: FieldValue.serverTimestamp() })
  } catch (error) {
    // Never fail the user's write because the audit log failed.
    console.error("[audit] Failed to write audit log:", error)
  }
}

/** Read recent audit logs (newest first). */
export async function listAuditLogs(limit = 100): Promise<AuditLog[]> {
  if (isMockDataMode()) return getMockStore().auditLogs.slice(0, limit)

  const snapshot = await getAdminDb()
    .collection(AUDIT_LOGS_COLLECTION)
    .orderBy("at", "desc")
    .limit(limit)
    .get()
  return snapshot.docs.map(
    (doc) => serialize({ ...doc.data(), id: doc.id }) as AuditLog
  )
}

// =====================================================
// Repository factory
// =====================================================

export function createRepository<T extends BaseRecord>(options: {
  /** Firestore collection name: plural snake_case, e.g. "co_so_kinh_doanh". */
  collection: string
  /** Initial data in mock mode. */
  mockData: () => T[]
  /** Log who did what and when, but not the content of the record. */
  privateContent?: boolean
}): Repository<T> {
  const { collection: name, mockData } = options
  const initialData = () => mockData() as unknown as Record<string, unknown>[]
  const audit = (entry: Parameters<typeof writeAuditLog>[0]) =>
    writeAuditLog(
      options.privateContent ? { ...entry, before: null, after: null } : entry
    )

  // ---------- MOCK implementation ----------
  const mock: Repository<T> = {
    collection: name,

    async list(listOptions) {
      const records = [...getMockCollection(name, initialData).values()].filter(
        (record) =>
          (listOptions?.includeDeleted || !record.isDeleted) &&
          matchesWhere(record, listOptions?.where)
      )
      return sortNewestFirst(structuredClone(records) as T[])
    },

    async getById(id) {
      const record = getMockCollection(name, initialData).get(id)
      if (!record || record.isDeleted) return null
      return structuredClone(record) as T
    },

    async create(data, actor) {
      const id = randomUUID()
      const at = nowIso()
      const record = {
        ...stripSystemFields(data as Record<string, unknown>),
        id,
        createdAt: at,
        updatedAt: at,
        createdBy: actor.uid,
        updatedBy: actor.uid,
        isDeleted: false,
      }
      getMockCollection(name, initialData).set(id, record)
      await audit({
        collection: name,
        docId: id,
        action: "create",
        before: null,
        after: record,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return structuredClone(record) as T
    },

    async createMany(items, actor) {
      for (const item of items) await mock.create(item, actor)
      return items.length
    },

    async update(id, patch, actor) {
      const collection = getMockCollection(name, initialData)
      const before = collection.get(id)
      if (!before || before.isDeleted) return null
      const after = {
        ...before,
        ...stripSystemFields(patch as Record<string, unknown>),
        updatedAt: nowIso(),
        updatedBy: actor.uid,
      }
      collection.set(id, after)
      await audit({
        collection: name,
        docId: id,
        action: "update",
        before,
        after,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return structuredClone(after) as T
    },

    async updateWith(id, compute, actor, action = "update") {
      const collection = getMockCollection(name, initialData)
      const before = collection.get(id)
      if (!before || before.isDeleted) return null
      // No await between the read and the write: atomic within one process.
      const patch = compute(structuredClone(before) as T)
      const after = {
        ...before,
        ...stripSystemFields(patch as Record<string, unknown>),
        updatedAt: nowIso(),
        updatedBy: actor.uid,
      }
      collection.set(id, after)
      await audit({
        collection: name,
        docId: id,
        action,
        before,
        after,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return structuredClone(after) as T
    },

    async remove(id, actor) {
      const collection = getMockCollection(name, initialData)
      const before = collection.get(id)
      if (!before || before.isDeleted) return false
      const at = nowIso()
      collection.set(id, {
        ...before,
        isDeleted: true,
        deletedAt: at,
        deletedBy: actor.uid,
        updatedAt: at,
        updatedBy: actor.uid,
      })
      await audit({
        collection: name,
        docId: id,
        action: "delete",
        before,
        after: null,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return true
    },
  }

  // ---------- FIRESTORE implementation ----------
  const ref = () => getAdminDb().collection(name)

  const firestore: Repository<T> = {
    collection: name,

    async list(listOptions) {
      let query: FirebaseFirestore.Query = ref()
      for (const [key, value] of Object.entries(listOptions?.where ?? {})) {
        query = query.where(key, "==", value)
      }
      const snapshot = await query.get()
      const records = snapshot.docs
        .map((doc) => serialize({ ...doc.data(), id: doc.id }) as T)
        // Filter soft-deleted in memory: avoids needing composite indexes.
        .filter((record) => listOptions?.includeDeleted || !record.isDeleted)
      return sortNewestFirst(records)
    },

    async getById(id) {
      const doc = await ref().doc(id).get()
      if (!doc.exists) return null
      const record = serialize({ ...doc.data(), id: doc.id }) as T
      return record.isDeleted ? null : record
    },

    async create(data, actor) {
      const docRef = ref().doc()
      const payload = {
        ...stripSystemFields(data as Record<string, unknown>),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        createdBy: actor.uid,
        updatedBy: actor.uid,
        isDeleted: false,
      }
      await docRef.set(payload)
      const created = (await firestore.getById(docRef.id)) as T
      await audit({
        collection: name,
        docId: docRef.id,
        action: "create",
        before: null,
        after: created,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return created
    },

    async createMany(items, actor) {
      const batch = getAdminDb().batch()
      const written = items.map((item) => {
        const docRef = ref().doc()
        const data = stripSystemFields(item as Record<string, unknown>)
        batch.set(docRef, {
          ...data,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          createdBy: actor.uid,
          updatedBy: actor.uid,
          isDeleted: false,
        })
        return { id: docRef.id, data }
      })
      await batch.commit()
      await Promise.all(
        written.map(({ id, data }) =>
          audit({
            collection: name,
            docId: id,
            action: "create",
            before: null,
            after: { ...data, id },
            userId: actor.uid,
            userEmail: actor.email ?? null,
          })
        )
      )
      return written.length
    },

    async update(id, patch, actor) {
      const before = await firestore.getById(id)
      if (!before) return null
      await ref()
        .doc(id)
        .update({
          ...stripSystemFields(patch as Record<string, unknown>),
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: actor.uid,
        })
      const after = (await firestore.getById(id)) as T
      await audit({
        collection: name,
        docId: id,
        action: "update",
        before,
        after,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return after
    },

    async updateWith(id, compute, actor, action = "update") {
      const docRef = ref().doc(id)
      const before = await getAdminDb().runTransaction(async (transaction) => {
        const doc = await transaction.get(docRef)
        if (!doc.exists) return null
        const current = serialize({ ...doc.data(), id: doc.id }) as T
        if (current.isDeleted) return null
        const patch = compute(structuredClone(current))
        transaction.update(docRef, {
          ...stripSystemFields(patch as Record<string, unknown>),
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: actor.uid,
        })
        return current
      })
      if (!before) return null
      const after = (await firestore.getById(id)) as T
      await audit({
        collection: name,
        docId: id,
        action,
        before,
        after,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return after
    },

    async remove(id, actor) {
      const before = await firestore.getById(id)
      if (!before) return false
      await ref().doc(id).update({
        isDeleted: true,
        deletedAt: FieldValue.serverTimestamp(),
        deletedBy: actor.uid,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: actor.uid,
      })
      await audit({
        collection: name,
        docId: id,
        action: "delete",
        before,
        after: null,
        userId: actor.uid,
        userEmail: actor.email ?? null,
      })
      return true
    },
  }

  // Pick the implementation per call so a changed env takes effect on restart
  // and tests can toggle DATA_MOCK_MODE.
  const pick = () => (isMockDataMode() ? mock : firestore)

  return {
    collection: name,
    list: (o) => pick().list(o),
    getById: (id) => pick().getById(id),
    create: (data, actor) => pick().create(data, actor),
    createMany: (items, actor) => pick().createMany(items, actor),
    update: (id, patch, actor) => pick().update(id, patch, actor),
    updateWith: (id, compute, actor, action) =>
      pick().updateWith(id, compute, actor, action),
    remove: (id, actor) => pick().remove(id, actor),
  }
}
