"use client"

import { ChevronRight, type LucideIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

type NavMainItem = {
  title: string
  url: string
  icon?: LucideIcon
  isActive?: boolean
  items?: {
    title: string
    url: string
    isActive?: boolean
  }[]
}

type NavMainProps = { label: string; items: NavMainItem[] }

/**
 * The sub item matching the current location. An item with a query string
 * (e.g. ?loai=ma_tuy) needs all of its parameters to be present, and beats the
 * plain item of the same path. Extra parameters in the location are ignored.
 */
function findActiveUrl(
  urls: string[],
  pathname: string,
  searchParams: URLSearchParams
) {
  let activeUrl: string | undefined
  let bestScore = -1
  for (const url of urls) {
    const [path, query] = url.split("?")
    const params = [...new URLSearchParams(query)]
    const matches =
      path === pathname &&
      params.every(([key, value]) => searchParams.get(key) === value)
    if (matches && params.length > bestScore) {
      activeUrl = url
      bestScore = params.length
    }
  }
  return activeUrl
}

function CollapsibleNavItem({
  item,
  activeUrl,
}: {
  item: NavMainItem
  activeUrl?: string
}) {
  const isActive = Boolean(item.isActive || activeUrl)
  const [open, setOpen] = useState(isActive)
  const [wasActive, setWasActive] = useState(isActive)

  // Open when navigation moves into this menu from elsewhere (dashboard, ⌘K).
  if (isActive !== wasActive) {
    setWasActive(isActive)
    if (isActive) setOpen(true)
  }

  return (
    <Collapsible
      asChild
      open={open}
      onOpenChange={setOpen}
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title} className="cursor-pointer">
            {item.icon && <item.icon />}
            <span>{item.title}</span>
            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.items?.map((subItem) => (
              <SidebarMenuSubItem key={subItem.title}>
                <SidebarMenuSubButton asChild className="cursor-pointer" isActive={activeUrl === subItem.url}>
                  <Link
                    href={subItem.url}
                    target={(item.title === "Auth Pages" || item.title === "Errors") ? "_blank" : undefined}
                    rel={(item.title === "Auth Pages" || item.title === "Errors") ? "noopener noreferrer" : undefined}
                  >
                    <span>{subItem.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function NavMainList({
  label,
  items,
  searchParams,
}: NavMainProps & { searchParams: URLSearchParams }) {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) =>
          item.items?.length ? (
            <CollapsibleNavItem
              key={item.title}
              item={item}
              activeUrl={findActiveUrl(
                item.items.map((subItem) => subItem.url),
                pathname,
                searchParams
              )}
            />
          ) : (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild tooltip={item.title} className="cursor-pointer" isActive={pathname === item.url}>
                <Link href={item.url}>
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        )}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function NavMainWithSearchParams(props: NavMainProps) {
  return <NavMainList {...props} searchParams={useSearchParams()} />
}

export function NavMain(props: NavMainProps) {
  // useSearchParams needs a Suspense boundary on prerendered pages.
  return (
    <Suspense
      fallback={<NavMainList {...props} searchParams={new URLSearchParams()} />}
    >
      <NavMainWithSearchParams {...props} />
    </Suspense>
  )
}
