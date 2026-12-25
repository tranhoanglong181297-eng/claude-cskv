"use client"

import { useCallback, useEffect, useState } from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { Lock } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import {
  api,
  ApiError,
  getErrorMessage,
  MODULE_LOCKED_EVENT,
} from "@/lib/api/client"
import {
  ACCESS_CODE_LENGTH,
  type UnlockStatus,
} from "@/lib/access-lock/types"
import { formatDateTime } from "@/lib/format"

const IDLE_MS = 15 * 60 * 1000
const CHECK_MS = 20 * 1000
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "scroll"] as const

interface AccessGateProps {
  /** Unlock route of the module, e.g. "/api/nghi-van/unlock". */
  url: string
  title: string
  /**
   * The form that sets the code, for modules where every user has their own.
   * Shown when there is no code yet, or when the user asks to change it.
   */
  renderSetup?: (onSaved: () => void) => React.ReactNode
}

/** `keepalive` lets the request finish while the page is closing. */
function lockOnServer(url: string) {
  void fetch(url, { method: "DELETE", keepalive: true }).catch(() => {})
}

/**
 * Asks for the access code every time the module is opened, and only then
 * renders its content. The server rejects every request without an unlock;
 * this component only decides what is on screen.
 */
export function AccessGate({
  children,
  ...props
}: AccessGateProps & { children: React.ReactNode }) {
  const { url } = props
  const [unlocked, setUnlocked] = useState(false)

  // While unlocked: lock on leaving, after 15 idle minutes, or when the server
  // says so (code changed, signed out elsewhere).
  useEffect(() => {
    if (!unlocked) return
    let lastActivity = Date.now()
    let active = false
    const lock = () => setUnlocked(false)
    const onActivity = () => {
      // Checked here too: timers stop while the computer sleeps.
      if (Date.now() - lastActivity > IDLE_MS) return lock()
      lastActivity = Date.now()
      active = true
    }
    const onPageHide = () => {
      lockOnServer(url)
      lock()
    }

    const timer = window.setInterval(async () => {
      if (Date.now() - lastActivity > IDLE_MS) return lock()
      try {
        if (active) {
          active = false
          await api.patch(url, {})
        } else {
          const { data } = await api.get<UnlockStatus>(url)
          if (!data.unlocked) lock()
        }
      } catch (error) {
        // A network error keeps the page; a refusal locks it.
        if (error instanceof ApiError && [401, 403, 423].includes(error.status)) {
          lock()
        }
      }
    }, CHECK_MS)

    for (const name of ACTIVITY) window.addEventListener(name, onActivity, true)
    window.addEventListener(MODULE_LOCKED_EVENT, lock)
    window.addEventListener("pagehide", onPageHide)
    return () => {
      window.clearInterval(timer)
      for (const name of ACTIVITY) {
        window.removeEventListener(name, onActivity, true)
      }
      window.removeEventListener(MODULE_LOCKED_EVENT, lock)
      window.removeEventListener("pagehide", onPageHide)
      lockOnServer(url)
    }
  }, [unlocked, url])

  if (unlocked) return children
  return <CodeForm {...props} onUnlocked={() => setUnlocked(true)} />
}

function CodeForm({
  url,
  title,
  renderSetup,
  onUnlocked,
}: AccessGateProps & { onUnlocked: () => void }) {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<UnlockStatus | null>(null)
  const [changing, setChanging] = useState(false)

  const loadStatus = useCallback(
    () =>
      api
        .get<UnlockStatus>(url)
        .then((result) => setStatus(result.data))
        .catch((reason) => setError(getErrorMessage(reason))),
    [url]
  )

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  // Allow typing again when the lockout ends.
  const lockedUntil = status?.lockedUntil
  useEffect(() => {
    if (!lockedUntil) return
    const timer = window.setTimeout(
      () => {
        setError("")
        void loadStatus()
      },
      Math.max(Date.parse(lockedUntil) - Date.now(), 0) + 1000
    )
    return () => window.clearTimeout(timer)
  }, [lockedUntil, loadStatus])

  async function submit(value: string) {
    setBusy(true)
    setError("")
    try {
      await api.post(url, { code: value })
      onUnlocked()
    } catch (reason) {
      setError(getErrorMessage(reason))
      setCode("")
      await loadStatus()
    } finally {
      setBusy(false)
    }
  }

  const disabled =
    busy || !status || !status.configured || Boolean(status.lockedUntil)

  if (renderSetup && status && (changing || !status.configured)) {
    return (
      <div className="mx-auto w-full max-w-md space-y-2 px-4 py-16">
        {renderSetup(() => {
          setChanging(false)
          setError("")
          void loadStatus()
        })}
        {changing ? (
          <Button
            variant="link"
            size="sm"
            className="cursor-pointer"
            onClick={() => setChanging(false)}
          >
            Quay lại nhập mã
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex justify-center px-4 py-16">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="justify-items-center">
          <Lock className="size-8 text-muted-foreground" />
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Nhập mã truy cập gồm 6 chữ số để xem dữ liệu.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3">
          {/* Remounted when enabled again, so that it takes the focus. */}
          <InputOTP
            key={disabled ? "off" : "on"}
            autoFocus={!disabled}
            maxLength={ACCESS_CODE_LENGTH}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            autoComplete="off"
            aria-label="Mã truy cập"
            value={code}
            disabled={disabled}
            onChange={setCode}
            onComplete={submit}
          >
            <InputOTPGroup>
              {Array.from({ length: ACCESS_CODE_LENGTH }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  mask
                  className="size-11 text-lg"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <div role="alert" className="text-sm text-destructive">
            {status?.lockedUntil ? (
              <p>
                Nhập sai quá 5 lần. Thử lại sau{" "}
                {formatDateTime(status.lockedUntil)}.
              </p>
            ) : status && !status.configured ? (
              <p>Chưa thiết lập mã truy cập. Liên hệ quản trị viên.</p>
            ) : error ? (
              <p>{error}</p>
            ) : null}
          </div>
          {renderSetup && status ? (
            <Button
              variant="link"
              size="sm"
              className="cursor-pointer"
              onClick={() => setChanging(true)}
            >
              Đổi hoặc quên mã truy cập
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
