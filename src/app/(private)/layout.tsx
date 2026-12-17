import { auth } from "@/auth"
import { PrivateShell } from "@/components/layouts/private-shell"
import { PreferencesProvider } from "@/components/preferences/preferences-provider"
import { SavedSidebarConfig } from "@/components/preferences/saved-sidebar-config"
import { ThemeScript, ThemeSync } from "@/components/preferences/theme-sync"
import { getPreferences } from "@/lib/preferences/preference-repository"
import type { Preferences } from "@/lib/preferences/types"

/**
 * The saved view state is read here, on the server, so that the first render of
 * every page already shows it (no flash of default values).
 */
export default async function PrivateLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  const uid = session?.user?.id ?? ""

  let preferences: Preferences = {}
  let loaded = false
  if (uid) {
    try {
      preferences = await getPreferences(uid)
      loaded = true
    } catch (error) {
      // The pages still work, with default values and without saving.
      console.error("[preferences] Failed to load:", error)
    }
  }

  return (
    // The key drops one account's state if another signs in on this tab.
    <PreferencesProvider
      key={uid}
      uid={uid}
      initial={preferences}
      loaded={loaded}
    >
      <ThemeScript uid={uid} preferences={preferences} />
      <ThemeSync />
      <SavedSidebarConfig>
        <PrivateShell>{children}</PrivateShell>
      </SavedSidebarConfig>
    </PreferencesProvider>
  )
}
