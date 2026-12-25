"use client"

import { useState } from "react"
import { Upload } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ConfirmDialog } from "@/components/records/confirm-dialog"
import type { ApiResponseBody } from "@/lib/api/route-helpers"

const NETWORK_ERROR = "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng."

async function readBody(response: Response) {
  return (await response.json().catch(() => null)) as ApiResponseBody | null
}

export function ExcelActions({
  apiUrl,
  onImported,
}: {
  /** e.g. "/api/doi-tuong" */
  apiUrl: string
  onImported: () => Promise<void>
}) {
  const [importing, setImporting] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  /** Question from the server before rows replace existing records. */
  const [question, setQuestion] = useState<string | null>(null)
  const [error, setError] = useState<{
    message: string
    rows?: string[]
  } | null>(null)

  function handleImport(event: React.FormEvent) {
    event.preventDefault()
    void upload(false)
  }

  async function upload(overwrite: boolean) {
    if (!file) {
      setError({ message: "Vui lòng chọn tệp Excel" })
      return
    }
    setBusy(true)
    setError(null)
    try {
      const form = new FormData()
      form.set("file", file)
      if (overwrite) form.set("overwrite", "true")
      const response = await fetch(`${apiUrl}/import`, {
        method: "POST",
        body: form,
      })
      const body = await readBody(response)
      if (body?.errors?._confirm?.[0]) {
        setQuestion(body.errors._confirm[0])
        return
      }
      if (!response.ok || !body?.success) {
        setError({
          message: body?.message ?? "Không nhập được tệp Excel",
          rows: body?.errors?.rows,
        })
        return
      }
      toast.success(body.message)
      close()
      await onImported()
    } catch {
      setError({ message: NETWORK_ERROR })
    } finally {
      setBusy(false)
    }
  }

  function close() {
    setImporting(false)
    setFile(null)
    setError(null)
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => setImporting(true)}
      >
        <Upload className="h-4 w-4" />
        <span className="hidden lg:block">Nhập Excel</span>
      </Button>

      {importing ? (
        <Dialog open onOpenChange={(open) => (open || busy ? null : close())}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
            <DialogHeader>
              <DialogTitle>Nhập từ Excel</DialogTitle>
              <DialogDescription>
                Tệp .xlsx theo mẫu, tối đa 500 dòng. Nếu có dòng lỗi thì không
                dòng nào được nhập.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleImport} className="space-y-4">
              <a
                href={`${apiUrl}/import`}
                download
                className="text-sm font-medium underline underline-offset-4"
              >
                Tải tệp mẫu
              </a>
              <Input
                type="file"
                accept=".xlsx"
                aria-label="Tệp Excel"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setError(null)
                }}
              />
              {error ? (
                <div role="alert" className="text-sm text-destructive">
                  <p>{error.message}</p>
                  {error.rows ? (
                    <ul className="mt-2 max-h-60 list-disc space-y-1 overflow-y-auto pl-5">
                      {error.rows.map((row) => (
                        <li key={row}>{row}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={close}
                  disabled={busy}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Đang nhập..." : "Nhập"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}

      {question ? (
        <ConfirmDialog
          title="Cập nhật số liệu đã có?"
          description={question}
          confirmLabel="Cập nhật"
          onConfirm={() => upload(true)}
          onClose={() => setQuestion(null)}
        />
      ) : null}
    </>
  )
}
