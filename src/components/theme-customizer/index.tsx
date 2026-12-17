"use client"

import React from "react"
import { Layout, Palette, RotateCcw, Settings, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useThemeManager } from "@/hooks/use-theme-manager"
import { useSidebarConfig } from "@/contexts/sidebar-context"
import { usePreferenceStore } from "@/components/preferences/preferences-provider"
import {
  DEFAULT_CUSTOMIZER,
  DEFAULT_SIDEBAR_CONFIG,
  restoreCustomizer,
  type CustomizerState,
} from "@/lib/preferences/ui-state"
import { ThemeTab } from "./theme-tab"
import { LayoutTab } from "./layout-tab"
import { ImportModal } from "./import-modal"
import { cn } from "@/lib/utils"
import type { ImportedTheme } from "@/types/theme-customizer"

interface ThemeCustomizerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ThemeCustomizer({ open, onOpenChange }: ThemeCustomizerProps) {
  const {
    applyImportedTheme,
    isDarkMode,
    resetTheme,
    applyRadius,
    setBrandColorsValues,
    applyTheme,
  } = useThemeManager()
  const { config: sidebarConfig, updateConfig: updateSidebarConfig } =
    useSidebarConfig()

  const [activeTab, setActiveTab] = React.useState("theme")
  const [importModalOpen, setImportModalOpen] = React.useState(false)
  const store = usePreferenceStore()
  const [saved, setSaved] = React.useState(() =>
    restoreCustomizer(store.get("ui-customizer"))
  )
  const latest = React.useRef(saved)
  const update = React.useCallback(
    (fields: Partial<CustomizerState>) => {
      latest.current = { ...latest.current, ...fields }
      setSaved(latest.current)
      store.set("ui-customizer", latest.current)
    },
    [store]
  )

  const handleReset = () => {
    // Complete reset to application defaults
    setBrandColorsValues({})
    resetTheme()
    applyRadius("0.5rem")
    update(DEFAULT_CUSTOMIZER)
    updateSidebarConfig(DEFAULT_SIDEBAR_CONFIG)
  }

  const handleImport = (themeData: ImportedTheme) => {
    // Clear other selections to indicate custom import is active
    update({ imported: themeData, theme: "", colors: {} })
    applyImportedTheme(themeData, isDarkMode)
  }

  const handleImportClick = () => {
    setImportModalOpen(true)
  }

  // Apply the saved look on load, and again when light/dark mode changes.
  const { theme: selectedTheme, imported, radius } = saved
  React.useLayoutEffect(() => {
    if (imported) {
      applyImportedTheme(imported, isDarkMode)
    } else if (selectedTheme) {
      applyTheme(selectedTheme, isDarkMode)
    }
    // Applying a preset clears every variable, so these come after it.
    if (radius) applyRadius(radius)
    for (const [name, color] of Object.entries(latest.current.colors)) {
      document.documentElement.style.setProperty(name, color)
    }
  }, [
    isDarkMode,
    imported,
    selectedTheme,
    radius,
    applyImportedTheme,
    applyTheme,
    applyRadius,
  ])

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
        <SheetContent
          side={sidebarConfig.side === "left" ? "right" : "left"}
          className="w-[400px] p-0 gap-0 pointer-events-auto [&>button]:hidden overflow-hidden flex flex-col"
          onInteractOutside={(e) => {
            // Prevent the sheet from closing when dialog is open
            if (importModalOpen) {
              e.preventDefault()
            }
          }}
        >
          <SheetHeader className="space-y-0 p-4 pb-2">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Settings className="h-4 w-4" />
              </div>
              <SheetTitle className="text-lg font-semibold">
                Tùy chỉnh giao diện
              </SheetTitle>
              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleReset}
                  className="cursor-pointer h-8 w-8"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                  className="cursor-pointer h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <SheetDescription className="text-sm text-muted-foreground sr-only">
              Tùy chỉnh màu sắc và bố cục giao diện.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="h-full flex flex-col"
            >
              <div className="py-2">
                <TabsList className="grid w-full grid-cols-2 rounded-none h-12 p-1.5">
                  <TabsTrigger
                    value="theme"
                    className="cursor-pointer data-[state=active]:bg-background"
                  >
                    <Palette className="h-4 w-4 mr-1" /> Theme
                  </TabsTrigger>
                  <TabsTrigger
                    value="layout"
                    className="cursor-pointer data-[state=active]:bg-background"
                  >
                    <Layout className="h-4 w-4 mr-1" /> Layout
                  </TabsTrigger>
                </TabsList>
                {/* <TabsList className="grid w-full grid-cols-2 rounded-none h-12 p-1.5">
                  <TabsTrigger value="theme" className="cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Palette className="h-4 w-4 mr-1" /> Màu sắc</TabsTrigger>
                  <TabsTrigger value="layout" className="cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Layout className="h-4 w-4 mr-1" /> Bố cục</TabsTrigger>
                </TabsList> */}
              </div>

              <TabsContent value="theme" className="flex-1 mt-0">
                <ThemeTab
                  selectedTheme={selectedTheme}
                  setSelectedTheme={(theme) => update({ theme, colors: {} })}
                  selectedRadius={radius ?? "0.5rem"}
                  setSelectedRadius={(radius) => update({ radius })}
                  setImportedTheme={(imported) => update({ imported })}
                  colors={saved.colors}
                  onColorChange={(name, color) =>
                    update({
                      colors: { ...latest.current.colors, [name]: color },
                    })
                  }
                  onImportClick={handleImportClick}
                />
              </TabsContent>

              <TabsContent value="layout" className="flex-1 mt-0">
                <LayoutTab />
              </TabsContent>
            </Tabs>
          </div>
        </SheetContent>
      </Sheet>

      <ImportModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        onImport={handleImport}
      />
    </>
  )
}

export function ThemeCustomizerTrigger({ onClick }: { onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      size="icon"
      variant="ghost"
      className={cn("h-9 w-9 cursor-pointer")}
      title="Tùy chỉnh giao diện"
      aria-label="Tùy chỉnh giao diện"
    >
      <Palette className="h-4 w-4" />
    </Button>
  )
}
