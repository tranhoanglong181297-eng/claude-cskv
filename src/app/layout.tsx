import type { Metadata } from "next"
import "./globals.css"

import { ThemeProvider } from "@/components/theme-provider"
import { SidebarConfigProvider } from "@/contexts/sidebar-context"
import { AuthProvider } from "@/components/auth-provider"
import { inter } from "@/lib/fonts"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { siteConfig } from "@/config/site"

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} antialiased`}
      // The saved light/dark class is added before React starts.
      suppressHydrationWarning
    >
      <body className={inter.className}>
        <ThemeProvider defaultTheme="system" storageKey="claude-cskv-theme">
          <TooltipProvider>
            <AuthProvider>
              <SidebarConfigProvider>{children}</SidebarConfigProvider>
            </AuthProvider>
          </TooltipProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  )
}
