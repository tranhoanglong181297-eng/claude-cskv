"use client"

import * as React from "react"

import { SidebarConfigProvider } from "@/contexts/sidebar-context"
import { restoreSidebarConfig } from "@/lib/preferences/ui-state"

import { usePreferenceStore } from "./preferences-provider"

/** Sidebar style, collapse mode and side, saved per account. */
export function SavedSidebarConfig({
  children,
}: {
  children: React.ReactNode
}) {
  const store = usePreferenceStore()
  const [initial] = React.useState(() =>
    restoreSidebarConfig(store.get("ui-layout"))
  )

  return (
    <SidebarConfigProvider
      initialConfig={initial}
      onChange={(config) => store.set("ui-layout", config)}
    >
      {children}
    </SidebarConfigProvider>
  )
}
