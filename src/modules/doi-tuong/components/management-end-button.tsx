"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/records/confirm-dialog"
import { api, getErrorMessage } from "@/lib/api/client"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { formatDate } from "@/lib/format"

import { getExpiry, todayInVietnam } from "../services/management-expiry"
import type { DoiTuong } from "../services/types/doi-tuong-types"

/** Tells the notification bell to reload. */
export const MANAGEMENT_CHANGED_EVENT = "doi-tuong-management-changed"

/**
 * "Xác nhận hết thời hạn quản lý": shown to admins from "Đến ngày" onward.
 * Nothing changes until the dialog is confirmed; the server checks the date
 * and the permission again, and refuses a second confirmation.
 */
export function ManagementEndButton({
  record,
  onDone,
}: {
  record: DoiTuong
  onDone: () => void | Promise<void>
}) {
  const { data: session } = useSession()
  const [asking, setAsking] = useState(false)

  const due = getExpiry(record, todayInVietnam())?.stage === "den_han"
  if (!due || !hasAdminAccess(session?.user)) return null

  async function confirm() {
    try {
      await api.post(`/api/doi-tuong/${record.id}/xac-nhan-het-han`, {
        denNgay: record.dienQuanLyDenNgay,
      })
    } catch (error) {
      // Keep both dialogs open so the user can retry.
      toast.error(getErrorMessage(error))
      throw error
    }
    toast.success("Đã xác nhận hết thời hạn quản lý")
    window.dispatchEvent(new Event(MANAGEMENT_CHANGED_EVENT))
    setAsking(false)
    // Closes the detail dialog and refreshes the list in place.
    await onDone()
  }

  return (
    <>
      <Button
        key="end-management"
        type="button"
        variant="destructive"
        onClick={() => setAsking(true)}
      >
        Xác nhận hết thời hạn quản lý
      </Button>
      {asking ? (
        <ConfirmDialog
          title="Xác nhận hết thời hạn quản lý?"
          description={`Diện quản lý của "${record.hoTen}" (đến ngày ${formatDate(record.dienQuanLyDenNgay ?? "")}) sẽ được chuyển sang mục "Tiền án, tiền sự" với nhãn "Diện quản lý đã kết thúc", sau đó bỏ khỏi diện quản lý hiện tại. Thao tác được ghi vào nhật ký hệ thống.`}
          confirmLabel="Xác nhận"
          onConfirm={confirm}
          keepOpenOnError
          onClose={() => setAsking(false)}
        />
      ) : null}
    </>
  )
}
