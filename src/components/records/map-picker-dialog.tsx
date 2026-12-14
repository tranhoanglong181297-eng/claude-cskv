"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatCoordinates, type Coordinates } from "@/lib/coordinates"

interface MapPickerDialogProps {
  initialPoint: Coordinates | null
  onConfirm: (point: Coordinates) => void
  onClose: () => void
}

/** Mount only while open. The map itself lives in the /api/ban-do iframe. */
export function MapPickerDialog({
  initialPoint,
  onConfirm,
  onClose,
}: MapPickerDialogProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const startPoint = useRef(initialPoint)
  const [point, setPoint] = useState(initialPoint)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const frame = frameRef.current?.contentWindow
      if (event.origin !== window.location.origin || event.source !== frame) {
        return
      }
      if (event.data?.type === "map:ready") {
        setStatus("ready")
        frame?.postMessage(
          { type: "map:init", point: startPoint.current },
          window.location.origin
        )
      } else if (event.data?.type === "map:pick") {
        setPoint({ lat: event.data.lat, lng: event.data.lng })
      } else if (event.data?.type === "map:error") {
        setStatus("error")
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Chọn vị trí trên bản đồ</DialogTitle>
          <DialogDescription>
            Nhấp vào bản đồ hoặc kéo ghim đến vị trí cần chọn.
          </DialogDescription>
        </DialogHeader>

        {status === "error" ? (
          <p className="text-sm text-destructive">
            Không tải được Google Maps. Kiểm tra kết nối mạng, khóa API và giới
            hạn tên miền của khóa, hoặc dán tọa độ vào ô &quot;Tọa độ&quot;.
          </p>
        ) : status === "loading" ? (
          <p className="text-sm text-muted-foreground">Đang tải bản đồ...</p>
        ) : null}

        <iframe
          ref={frameRef}
          src="/api/ban-do"
          title="Bản đồ chọn vị trí"
          // Send Google the site's origin only, never the current page URL.
          referrerPolicy="origin"
          className="h-[55vh] w-full rounded-md border"
        />

        <p className="text-sm text-muted-foreground" aria-live="polite">
          {point
            ? `Tọa độ đã chọn: ${formatCoordinates(point)}`
            : "Chưa chọn vị trí."}
        </p>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="button"
            disabled={!point || status !== "ready"}
            onClick={() => point && onConfirm(point)}
          >
            Xác nhận
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
