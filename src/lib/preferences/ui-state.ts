/** Validation of saved display settings; invalid values fall back one by one. */
import type { SidebarConfig } from "@/contexts/sidebar-context"
import { radiusOptions } from "@/config/theme-customizer-constants"
import { themes } from "@/config/theme-data"
import type { ImportedTheme } from "@/types/theme-customizer"

export const THEME_STORAGE_KEY = "claude-cskv-theme"

export function isTheme(value: unknown): value is "dark" | "light" | "system" {
  return value === "dark" || value === "light" || value === "system"
}

export const DEFAULT_SIDEBAR_CONFIG: SidebarConfig = {
  variant: "inset",
  collapsible: "offcanvas",
  side: "left",
}

const oneOf = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
) => (allowed.includes(value as T) ? (value as T) : fallback)

export function restoreSidebarConfig(saved: unknown): SidebarConfig {
  const value = (saved ?? {}) as Partial<SidebarConfig>
  return {
    variant: oneOf(
      value.variant,
      ["sidebar", "floating", "inset"],
      DEFAULT_SIDEBAR_CONFIG.variant
    ),
    collapsible: oneOf(
      value.collapsible,
      ["offcanvas", "icon", "none"],
      DEFAULT_SIDEBAR_CONFIG.collapsible
    ),
    side: oneOf(value.side, ["left", "right"], DEFAULT_SIDEBAR_CONFIG.side),
  }
}

export type CustomizerState = {
  /** Preset name; "" while an imported theme is active. */
  theme: string
  /** null until the user picks one, leaving the stylesheet's radius. */
  radius: string | null
  imported: ImportedTheme | null
  /** Brand colors changed by hand, by CSS variable. */
  colors: Record<string, string>
}

export const DEFAULT_CUSTOMIZER: CustomizerState = {
  theme: "default",
  radius: null,
  imported: null,
  colors: {},
}

export function restoreCustomizer(saved: unknown): CustomizerState {
  const value = (saved ?? {}) as Partial<CustomizerState>
  const imported =
    value.imported?.light && value.imported.dark ? value.imported : null
  const known = themes.some((theme) => theme.value === value.theme)
  return {
    theme: imported ? "" : known ? value.theme! : DEFAULT_CUSTOMIZER.theme,
    radius: radiusOptions.some((option) => option.value === value.radius)
      ? value.radius!
      : null,
    imported,
    colors: Object.fromEntries(
      Object.entries(value.colors ?? {}).filter(
        ([name, color]) => name.startsWith("--") && typeof color === "string"
      )
    ),
  }
}
