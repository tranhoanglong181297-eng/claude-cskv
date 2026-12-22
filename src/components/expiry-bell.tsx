"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Bell } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { usePreferenceStore } from "@/components/preferences/preferences-provider"
import { khuPhoLabel } from "@/config/khu-pho"
import { api } from "@/lib/api/client"
import { formatDate, labelOf } from "@/lib/format"
import { cn } from "@/lib/utils"
import { MANAGEMENT_CHANGED_EVENT } from "@/modules/doi-tuong/components/management-end-button"
import type { ExpiryAlert } from "@/modules/doi-tuong/services/management-expiry"
import { DIEN_QUAN_LY } from "@/modules/doi-tuong/services/types/doi-tuong-types"

const READ_KEY = "canh-bao-dq-da-doc"
const REFRESH_MS = 10 * 60 * 1000
const TOAST_FLAG = "cskv-expiry-toast"

type Payload = { today: string; alerts: ExpiryAlert[] }

function daysText(alert: ExpiryAlert): string {
  if (alert.daysLeft > 0) return `Còn ${alert.daysLeft} ngày`
  if (alert.daysLeft === 0) return "Đến hạn hôm nay"
  return `Quá hạn ${-alert.daysLeft} ngày`
}

/** Saved per account: keys of the alerts already read. */
function useReadKeys() {
  const store = usePreferenceStore()
  const [read, setRead] = React.useState<string[]>(() => {
    const saved = store.get(READ_KEY)
    return Array.isArray(saved)
      ? saved.filter((key): key is string => typeof key === "string")
      : []
  })
  const save = React.useCallback(
    (next: string[]) => {
      setRead(next)
      store.set(READ_KEY, next)
    },
    [store]
  )
  return [read, save] as const
}

/**
 * Bell in the header: "Ma túy" management periods and community sentences ending within 10 days or
 * already due. The second alert (due) has its own key, so it is unread again
 * even when the first one was read. Alerts stay until the end of the
 * management is confirmed.
 */
export function ExpiryBell() {
  const router = useRouter()
  const store = usePreferenceStore()
  const [alerts, setAlerts] = React.useState<ExpiryAlert[]>([])
  const [loaded, setLoaded] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [read, saveRead] = useReadKeys()

  const load = React.useCallback(async () => {
    try {
      const result = await api.get<Payload>("/api/doi-tuong/canh-bao")
      setAlerts(result.data.alerts)
      setLoaded(true)
      return result.data.alerts
    } catch {
      // The bell is optional: keep the last list when loading fails.
      return null
    }
  }, [])

  // On every app load, when the tab is shown again, after a confirmation and
  // every few minutes (the day may change while the page stays open).
  React.useEffect(() => {
    void load().then((list) => {
      if (!list || list.length === 0) return
      // One toast per sign-in (per tab session).
      const flag = `${TOAST_FLAG}:${store.uid}`
      if (sessionStorage.getItem(flag)) return
      sessionStorage.setItem(flag, "1")
      toast.warning(
        `Có ${list.length} đối tượng sắp hết hoặc đến hạn thời gian quản lý, chấp hành`,
        { action: { label: "Xem", onClick: () => setOpen(true) } }
      )
    })
    const reload = () => void load()
    const onVisible = () => {
      if (document.visibilityState === "visible") reload()
    }
    const timer = setInterval(reload, REFRESH_MS)
    window.addEventListener(MANAGEMENT_CHANGED_EVENT, reload)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(timer)
      window.removeEventListener(MANAGEMENT_CHANGED_EVENT, reload)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [load, store])

  // Forget read marks of alerts that no longer exist (confirmed or renewed).
  React.useEffect(() => {
    if (!loaded) return
    const current = new Set(alerts.map((alert) => alert.key))
    const kept = read.filter((key) => current.has(key))
    if (kept.length !== read.length) saveRead(kept)
  }, [alerts, loaded, read, saveRead])

  const unread = alerts.filter((alert) => !read.includes(alert.key))

  function openRecord(alert: ExpiryAlert) {
    if (!read.includes(alert.key)) saveRead([...read, alert.key])
    setOpen(false)
    router.push(`/doi-tuong?xem=${encodeURIComponent(alert.recordId)}`)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative cursor-pointer"
          aria-label={
            unread.length > 0
              ? `Thông báo, ${unread.length} chưa đọc`
              : "Thông báo"
          }
        >
          <Bell className="h-4 w-4" />
          {unread.length > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-medium text-white">
              {unread.length > 99 ? "99+" : unread.length}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-sm font-medium">Thông báo</p>
            <p className="text-xs text-muted-foreground">
              Thời hạn quản lý (ma túy) và chấp hành án cộng đồng
            </p>
          </div>
          {unread.length > 0 ? (
            <Button
              variant="link"
              size="sm"
              className="h-auto cursor-pointer px-0"
              onClick={() =>
                saveRead([...new Set([...read, ...alerts.map((a) => a.key)])])
              }
            >
              Đánh dấu đã đọc
            </Button>
          ) : null}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {alerts.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Không có thông báo nào.
            </p>
          ) : (
            <ul className="divide-y">
              {alerts.map((alert) => {
                const isRead = read.includes(alert.key)
                const due = alert.stage === "den_han"
                return (
                  <li key={alert.key}>
                    <button
                      type="button"
                      onClick={() => openRecord(alert)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left text-sm hover:bg-accent",
                        !isRead && "bg-accent/40"
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate",
                            isRead ? "font-normal" : "font-semibold"
                          )}
                        >
                          {alert.hoTen}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "shrink-0",
                            due
                              ? "border-red-300 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
                              : "border-yellow-400 bg-yellow-100 text-yellow-900 dark:border-yellow-700 dark:bg-yellow-950 dark:text-yellow-300"
                          )}
                        >
                          {due
                            ? alert.group === "thi_hanh_an"
                              ? "Đến hạn chấp hành xong"
                              : "Đến hạn xác nhận"
                            : "Sắp hết thời hạn"}
                        </Badge>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {khuPhoLabel(alert.khuPho)} ·{" "}
                        {alert.group === "thi_hanh_an"
                          ? `Thi hành án cộng đồng${alert.toiDanh ? `: ${alert.toiDanh}` : ""}`
                          : labelOf(DIEN_QUAN_LY, alert.dienQuanLy ?? "")}
                      </span>
                      <span className="text-xs">
                        Đến ngày {formatDate(alert.denNgay)} ·{" "}
                        <span className={cn(due && "font-medium text-destructive")}>
                          {daysText(alert)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
