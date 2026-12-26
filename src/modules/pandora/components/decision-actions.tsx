"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ApiError, getErrorMessage } from "@/lib/api/client"

import { decidePandora } from "../services/pandora-services"
import {
  quyetDinhSchema,
  type Pandora,
  type QuyetDinh,
} from "../services/types/pandora-types"

type Action = QuyetDinh["hanhDong"]

const TEXTS: Record<
  Action,
  { title: string; description: string; confirm: string }
> = {
  duyet: {
    title: "Phê duyệt hồ sơ?",
    description:
      "Hồ sơ sẽ được mở khóa đến ngày rà soát. Số vụ việc, vai trò, căn cứ, mục đích, ngày rà soát và họ tên không thể sửa sau khi phê duyệt.",
    confirm: "Phê duyệt",
  },
  gia_han: {
    title: "Gia hạn hồ sơ?",
    description: "Hồ sơ sẽ được mở khóa đến ngày rà soát mới.",
    confirm: "Gia hạn",
  },
  dong: {
    title: "Đóng hồ sơ?",
    description:
      "Nội dung hồ sơ sẽ bị khóa. Hồ sơ đã đóng không thể mở lại.",
    confirm: "Đóng hồ sơ",
  },
}

/** Buttons of the approver; the server checks every condition again. */
export function DecisionActions({
  record,
  onDone,
}: {
  record: Pandora
  onDone: () => Promise<void>
}) {
  const [action, setAction] = useState<Action | null>(null)
  if (!record.coTheDuyet) return null

  return (
    <>
      {record.tinhTrang === "cho_duyet" ? (
        <Button type="button" onClick={() => setAction("duyet")}>
          Phê duyệt
        </Button>
      ) : null}
      {record.tinhTrang === "den_han" ? (
        <Button type="button" onClick={() => setAction("gia_han")}>
          Gia hạn
        </Button>
      ) : null}
      <Button
        type="button"
        variant="destructive"
        onClick={() => setAction("dong")}
      >
        Đóng hồ sơ
      </Button>
      {action ? (
        <DecisionDialog
          record={record}
          action={action}
          onDone={onDone}
          onClose={() => setAction(null)}
        />
      ) : null}
    </>
  )
}

/** No <form> here: its submit event would reach the profile's own form. */
function DecisionDialog({
  record,
  action,
  onDone,
  onClose,
}: {
  record: Pandora
  action: Action
  onDone: () => Promise<void>
  onClose: () => void
}) {
  const [lyDo, setLyDo] = useState("")
  const [ngayRaSoat, setNgayRaSoat] = useState("")
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [isBusy, setIsBusy] = useState(false)
  const texts = TEXTS[action]

  async function confirm() {
    const parsed = quyetDinhSchema.safeParse({
      hanhDong: action,
      lyDo,
      ngayRaSoat,
    })
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ])
        )
      )
      return
    }

    setIsBusy(true)
    try {
      const result = await decidePandora(record.id, parsed.data)
      toast.success(result.message)
      await onDone()
    } catch (error) {
      toast.error(getErrorMessage(error))
      if (error instanceof ApiError) {
        setErrors({ ngayRaSoat: error.errors?.ngayRaSoat?.[0] })
      }
      setIsBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open || isBusy ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription>
            {record.hoTen} · Vụ việc {record.soVuViec}. {texts.description}
          </DialogDescription>
        </DialogHeader>
        {action === "gia_han" ? (
          <div className="space-y-2">
            <Label htmlFor="decision-date">Ngày rà soát mới *</Label>
            <Input
              id="decision-date"
              type="date"
              value={ngayRaSoat}
              aria-invalid={Boolean(errors.ngayRaSoat)}
              onChange={(event) => setNgayRaSoat(event.target.value)}
            />
            {errors.ngayRaSoat ? (
              <p className="text-sm text-destructive">{errors.ngayRaSoat}</p>
            ) : null}
          </div>
        ) : null}
        {action !== "duyet" ? (
          <div className="space-y-2">
            <Label htmlFor="decision-reason">Lý do *</Label>
            <Textarea
              id="decision-reason"
              value={lyDo}
              maxLength={1000}
              aria-invalid={Boolean(errors.lyDo)}
              onChange={(event) => setLyDo(event.target.value)}
            />
            {errors.lyDo ? (
              <p className="text-sm text-destructive">{errors.lyDo}</p>
            ) : null}
          </div>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={onClose}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant={action === "dong" ? "destructive" : "default"}
            disabled={isBusy}
            onClick={confirm}
          >
            {isBusy ? "Đang xử lý..." : texts.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
