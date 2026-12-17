/**
 * Client copy of the user's saved view state. The database is the source of
 * truth; localStorage only holds changes that have not reached it yet.
 */
import type { PreferenceEntry, Preferences } from "./types"

const SAVE_DELAY_MS = 600

export const pendingStorageKey = (uid: string) => `cskv-view-pending:${uid}`

export class PreferenceStore {
  private entries: Preferences
  private dirty = new Set<string>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private saving: Promise<void> = Promise.resolve()

  constructor(
    readonly uid: string,
    initial: Preferences,
    /** False when loading failed: saving could overwrite the stored state. */
    private readonly canSave: boolean
  ) {
    this.entries = { ...initial }
  }

  get(key: string): unknown {
    return this.entries[key]?.v
  }

  set(key: string, value: unknown) {
    if (JSON.stringify(this.get(key)) === JSON.stringify(value)) return
    this.entries[key] = { v: value, t: Date.now() }
    this.dirty.add(key)
    this.cachePending()
    this.schedule()
  }

  /** Change some fields of an object value, keeping the rest. */
  patch(key: string, fields: object) {
    const current = this.get(key)
    this.set(key, {
      ...(current && typeof current === "object" ? current : {}),
      ...fields,
    })
  }

  /**
   * Take over changes that an earlier page could not save (tab closed,
   * offline). Returns true if any was newer than the server's copy.
   */
  restorePending(): boolean {
    let pending: Preferences
    try {
      pending = JSON.parse(
        localStorage.getItem(pendingStorageKey(this.uid)) ?? "{}"
      )
    } catch {
      return false
    }
    let restored = false
    for (const [key, entry] of Object.entries(pending)) {
      if (entry.t > (this.entries[key]?.t ?? 0)) {
        this.entries[key] = entry
        this.dirty.add(key)
        restored = true
      }
    }
    if (this.dirty.size > 0) this.schedule()
    return restored
  }

  /** Save now. `keepalive` lets the request outlive a closing page. */
  flush(keepalive = false): Promise<void> {
    clearTimeout(this.timer)
    this.saving = this.saving.then(() => this.send(keepalive))
    return this.saving
  }

  private schedule() {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.flush(), SAVE_DELAY_MS)
  }

  private async send(keepalive: boolean) {
    if (!this.canSave || this.dirty.size === 0) return
    const sent: Record<string, PreferenceEntry> = {}
    for (const key of this.dirty) sent[key] = this.entries[key]

    try {
      const response = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: this.uid, entries: sent }),
        keepalive,
      })
      // Kept in localStorage and retried with the next change or page load.
      if (!response.ok) return
    } catch {
      return
    }

    for (const [key, entry] of Object.entries(sent)) {
      if (this.entries[key] === entry) this.dirty.delete(key)
    }
    this.cachePending()
  }

  private cachePending() {
    try {
      const storageKey = pendingStorageKey(this.uid)
      if (this.dirty.size === 0) {
        localStorage.removeItem(storageKey)
        return
      }
      const pending: Preferences = {}
      for (const key of this.dirty) pending[key] = this.entries[key]
      localStorage.setItem(storageKey, JSON.stringify(pending))
    } catch {
      // Storage full or blocked: the database save still runs.
    }
  }
}
