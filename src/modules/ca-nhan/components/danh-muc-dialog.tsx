"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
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
import { getErrorMessage } from "@/lib/api/client"

import { danhMucService } from "../services/ca-nhan-services"
import {
  danhMucInputSchema,
  type DanhMucInput,
} from "../services/types/tai-san-types"

const LISTS = [
  { key: "nhomTaiSan", title: "Nhóm tài sản", add: "Thêm nhóm tài sản" },
  { key: "loaiKeKhai", title: "Loại kê khai", add: "Thêm loại kê khai" },
] as const

/** Edit the user's asset groups and declaration types. */
export function DanhMucDialog({
  initial,
  onSaved,
  onClose,
}: {
  initial: DanhMucInput
  onSaved: (value: DanhMucInput) => void
  onClose: () => void
}) {
  const [lists, setLists] = useState(initial)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const change = (
    key: keyof DanhMucInput,
    items: DanhMucInput[keyof DanhMucInput]
  ) => setLists({ ...lists, [key]: items })

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = danhMucInputSchema.safeParse(lists)
    if (!parsed.success) {
      const [issue] = parsed.error.issues
      const list = LISTS.find((item) => item.key === issue.path[0])
      return setError(`${list?.title}: ${issue.message}`)
    }
    setBusy(true)
    setError("")
    try {
      const result = await danhMucService.save(parsed.data)
      toast.success(result.message)
      onSaved(result.data)
      onClose()
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open || busy ? null : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Danh mục kê khai</DialogTitle>
          <DialogDescription>
            Danh mục riêng của bạn. Mục đang được dùng trong bản kê khai có thể
            đổi tên nhưng không xóa được.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {LISTS.map(({ key, title, add }) => (
            <fieldset key={key} className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">{title}</legend>
              {lists[key].map((item, index) => (
                <div key={item.value} className="flex items-center gap-2">
                  <Input
                    value={item.label}
                    maxLength={100}
                    aria-label={`${title} ${index + 1}`}
                    onChange={(event) =>
                      change(
                        key,
                        lists[key].map((other) =>
                          other === item
                            ? { ...item, label: event.target.value }
                            : other
                        )
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="cursor-pointer"
                    aria-label={`Xóa ${item.label || "mục này"}`}
                    title="Xóa"
                    onClick={() =>
                      change(
                        key,
                        lists[key].filter((other) => other !== item)
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="cursor-pointer"
                onClick={() =>
                  change(key, [
                    ...lists[key],
                    {
                      value: `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
                      label: "",
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                {add}
              </Button>
            </fieldset>
          ))}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={busy}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
