"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/records/confirm-dialog"
import { api, getErrorMessage } from "@/lib/api/client"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { formatDate } from "@/lib/format"

import {
  getExpiry,
  todayInVietnam,
  type ExpiryGroup,
} from "../services/management-expiry"
import type { DoiTuong } from "../services/types/doi-tuong-types"

/** Tells the notification bell to reload. */
export const MANAGEMENT_CHANGED_EVENT = "doi-tuong-management-changed"

/**
 * "Xác nhận hết thời hạn quản lý": shown to admins from "Đến ngày" onward.
 * Nothing changes until the dialog is confirmed; the server checks the date
 * and the permission again, and refuses a second confirmation.
 */
export function ManagementEndButton(props: {
  record: DoiTuong
  onDone: () => void | Promise<void>
}) {
  return (
    <>
      <EndButton {...props} group="ma_tuy" />
      <EndButton {...props} group="thi_hanh_an" />
    </>
  )
}

function EndButton({
  record,
  onDone,
  group,
}: {
  record: DoiTuong
  onDone: () => void | Promise<void>
  group: ExpiryGroup
}) {
  const { data: session } = useSession()
  const [asking, setAsking] = useState(false)

  const sentence = group === "thi_hanh_an"
  const denNgay = sentence ? record.thadDenNgay : record.dienQuanLyDenNgay
  const due = getExpiry(record, todayInVietnam(), group)?.stage === "den_han"
  if (!due || !hasAdminAccess(session?.user)) return null

  async function confirm() {
    try {
      await api.post(`/api/doi-tuong/${record.id}/xac-nhan-het-han`, {
        denNgay,
        nhom: group,
      })
    } catch (error) {
      // Keep both dialogs open so the user can retry.
      toast.error(getErrorMessage(error))
      throw error
    }
    toast.success(
      sentence ? "Đã xác nhận chấp hành xong" : "Đã xác nhận hết thời hạn quản lý"
    )
    window.dispatchEvent(new Event(MANAGEMENT_CHANGED_EVENT))
    setAsking(false)
    // Closes the detail dialog and refreshes the list in place.
    await onDone()
  }

  return (
    <>
      <Button
        key={sentence ? "end-sentence" : "end-management"}
        type="button"
        variant="destructive"
        onClick={() => setAsking(true)}
      >
        {sentence
          ? "Xác nhận chấp hành xong thi hành án"
          : "Xác nhận hết thời hạn quản lý"}
      </Button>
      {asking ? (
        <ConfirmDialog
          title={
            sentence
              ? "Xác nhận chấp hành xong thi hành án?"
              : "Xác nhận hết thời hạn quản lý?"
          }
          description={
            sentence
              ? `Thông tin thi hành án cộng đồng của "${record.hoTen}" (đến ngày ${formatDate(denNgay ?? "")}) gồm tội danh, hình phạt, TAND xử, số bản án/quyết định và thời gian chấp hành sẽ được chuyển sang mục "Tiền án, tiền sự", sau đó bỏ khỏi thi hành án hiện tại. Thao tác được ghi vào nhật ký hệ thống.`
              : `Diện quản lý của "${record.hoTen}" (đến ngày ${formatDate(denNgay ?? "")}) sẽ được chuyển sang mục "Tiền án, tiền sự" với nhãn "Diện quản lý đã kết thúc", sau đó bỏ khỏi diện quản lý hiện tại. Thao tác được ghi vào nhật ký hệ thống.`
          }
          confirmLabel="Xác nhận"
          onConfirm={confirm}
          keepOpenOnError
          onClose={() => setAsking(false)}
        />
      ) : null}
    </>
  )
}
