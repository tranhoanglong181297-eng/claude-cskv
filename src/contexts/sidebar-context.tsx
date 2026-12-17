"use client"

import * as React from "react"

export interface SidebarConfig {
  variant: "sidebar" | "floating" | "inset"
  collapsible: "offcanvas" | "icon" | "none"
  side: "left" | "right"
}

export interface SidebarContextValue {
  config: SidebarConfig
  updateConfig: (config: Partial<SidebarConfig>) => void
}

export const SidebarContext = React.createContext<SidebarContextValue | null>(null)

export function SidebarConfigProvider({
  children,
  initialConfig,
  onChange,
}: {
  children: React.ReactNode
  initialConfig?: SidebarConfig
  onChange?: (config: SidebarConfig) => void
}) {
  const [config, setConfig] = React.useState<SidebarConfig>(
    initialConfig ?? {
      variant: "inset",
      collapsible: "offcanvas",
      side: "left",
    }
  )
  // Updates may arrive several times before the next render.
  const latest = React.useRef(config)

  const updateConfig = React.useCallback(
    (newConfig: Partial<SidebarConfig>) => {
      latest.current = { ...latest.current, ...newConfig }
      setConfig(latest.current)
      onChange?.(latest.current)
    },
    [onChange]
  )

  return (
    <SidebarContext.Provider value={{ config, updateConfig }}>
      {children}
    </SidebarContext.Provider>
  )
}

export function useSidebarConfig() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebarConfig must be used within a SidebarConfigProvider")
  }
  return context
}
