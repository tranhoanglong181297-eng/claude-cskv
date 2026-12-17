"use client"

import * as React from "react"

import { pendingStorageKey } from "@/lib/preferences/preference-store"
import type { Preferences } from "@/lib/preferences/types"
import { THEME_STORAGE_KEY, isTheme } from "@/lib/preferences/ui-state"
import { useTheme } from "@/hooks/use-theme"

import { usePreferenceStore } from "./preferences-provider"

/** Which account the theme in localStorage belongs to. */
const OWNER_KEY = `${THEME_STORAGE_KEY}-owner`

/**
 * Runs before the first paint of a full page load, so a new browser does not
 * flash the wrong light/dark mode.
 */
export function ThemeScript({
  uid,
  preferences,
}: {
  uid: string
  preferences: Preferences
}) {
  const saved = preferences["ui-theme"]
  if (!isTheme(saved?.v)) return null

  const args = JSON.stringify([
    THEME_STORAGE_KEY,
    pendingStorageKey(uid),
    saved.v,
    saved.t,
  ]).replace(/</g, "\\u003c")
  const script = `(function(a){try{
var p=JSON.parse(localStorage.getItem(a[1])||"{}")["ui-theme"];
var t=p&&p.t>a[3]?p.v:a[2];
localStorage.setItem(a[0],t);
var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);
var c=document.documentElement.classList;c.remove("light","dark");c.add(d?"dark":"light");
}catch(e){}})(${args})`

  return (
    <script
      // Only the server-rendered copy runs; React must not execute it again.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  )
}

/** Keeps the light/dark choice and the account's saved one in step. */
export function ThemeSync() {
  const store = usePreferenceStore()
  const { theme, setTheme } = useTheme()
  // The theme expected after restoring; changes before that are not saved.
  const expected = React.useRef<string | null>(null)
  const restored = React.useRef(false)

  React.useLayoutEffect(() => {
    // Once only, even when React repeats effects: the owner key changes below.
    if (restored.current) return
    restored.current = true
    const saved = store.get("ui-theme")
    const owner = localStorage.getItem(OWNER_KEY)
    // Another account's theme on this browser must not be inherited.
    const next = isTheme(saved)
      ? saved
      : owner && owner !== store.uid
        ? "system"
        : theme
    localStorage.setItem(OWNER_KEY, store.uid)
    expected.current = next
    setTheme(next)
    // The provider is keyed by account, so a new account remounts this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store])

  React.useEffect(() => {
    if (expected.current !== null) {
      if (theme !== expected.current) return
      expected.current = null
    }
    store.set("ui-theme", theme)
  }, [store, theme])

  return null
}
