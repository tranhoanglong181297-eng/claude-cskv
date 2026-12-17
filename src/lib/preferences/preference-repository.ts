/**
 * Per-user view state, one document per account. SERVER ONLY.
 *
 * Deliberately not built on `createRepository`: these writes happen on every
 * filter change and must not fill the audit log.
 */
import { getAdminDb } from "@/lib/firebase/admin"
import { isMockDataMode } from "@/lib/firebase/repository"

import type { Preferences } from "./types"

const COLLECTION = "user_preferences"

const globalForMock = globalThis as typeof globalThis & {
  __cskvPreferences?: Map<string, Preferences>
}

const mockStore = () =>
  (globalForMock.__cskvPreferences ??= new Map<string, Preferences>())

// Values are stored as JSON text: Firestore rejects some shapes (nested arrays).
type Stored = Record<string, { json: string; t: number }>

export async function getPreferences(uid: string): Promise<Preferences> {
  if (isMockDataMode()) return structuredClone(mockStore().get(uid) ?? {})

  const snapshot = await getAdminDb().collection(COLLECTION).doc(uid).get()
  const result: Preferences = {}
  for (const [key, entry] of Object.entries((snapshot.data() ?? {}) as Stored)) {
    try {
      result[key] = { v: JSON.parse(entry.json), t: entry.t }
    } catch {
      // A damaged entry is ignored; the others are still restored.
    }
  }
  return result
}

/** Replace the given keys; other keys are left as they are. */
export async function savePreferences(
  uid: string,
  entries: Preferences
): Promise<void> {
  if (isMockDataMode()) {
    mockStore().set(uid, {
      ...mockStore().get(uid),
      ...structuredClone(entries),
    })
    return
  }

  const stored: Stored = {}
  for (const [key, { v, t }] of Object.entries(entries)) {
    stored[key] = { json: JSON.stringify(v), t }
  }
  await getAdminDb()
    .collection(COLLECTION)
    .doc(uid)
    .set(stored, { mergeFields: Object.keys(stored) })
}
