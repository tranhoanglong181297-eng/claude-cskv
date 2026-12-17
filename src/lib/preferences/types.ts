/** A saved value and when it was changed (ms since epoch, client clock). */
export type PreferenceEntry = { v: unknown; t: number }

/** Saved view state of one user, by key (e.g. "table-doi-tuong"). */
export type Preferences = Record<string, PreferenceEntry>

export const PREFERENCE_KEY_PATTERN = /^[a-z0-9-]{1,40}$/
export const PREFERENCE_MAX_BYTES = 50_000
