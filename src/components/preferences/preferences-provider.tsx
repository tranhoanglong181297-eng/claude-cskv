"use client"

import * as React from "react"

import { PreferenceStore } from "@/lib/preferences/preference-store"
import type { Preferences } from "@/lib/preferences/types"

const PreferencesContext = React.createContext<PreferenceStore | null>(null)

let activeStore: PreferenceStore | null = null

/** Save outstanding changes, e.g. before signing out. */
export async function flushPreferences() {
  // Do not hold up signing out on a slow connection.
  await Promise.race([
    activeStore?.flush(),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ])
}

export function PreferencesProvider({
  uid,
  initial,
  loaded,
  children,
}: {
  uid: string
  initial: Preferences
  loaded: boolean
  children: React.ReactNode
}) {
  const [store] = React.useState(
    () => new PreferenceStore(uid, initial, loaded)
  )
  // Bumped to remount the pages when unsaved local changes were taken over.
  const [version, setVersion] = React.useState(0)

  React.useLayoutEffect(() => {
    activeStore = store
    if (store.restorePending()) setVersion((v) => v + 1)

    const save = () => void store.flush(true)
    const onVisibility = () => {
      if (document.visibilityState === "hidden") save()
    }
    window.addEventListener("pagehide", save)
    window.addEventListener("online", save)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.removeEventListener("pagehide", save)
      window.removeEventListener("online", save)
      document.removeEventListener("visibilitychange", onVisibility)
      save()
    }
  }, [store])

  return (
    <PreferencesContext.Provider value={store}>
      <React.Fragment key={version}>{children}</React.Fragment>
    </PreferencesContext.Provider>
  )
}

export function usePreferenceStore() {
  const store = React.useContext(PreferencesContext)
  if (!store) {
    throw new Error("usePreferenceStore must be used in PreferencesProvider")
  }
  return store
}
