"use client"

import { useState } from "react"
import { Download, FileSpreadsheet, Upload } from "lucide-react"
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
import type { ApiResponseBody } from "@/lib/api/route-helpers"
import type {
  DuplicateAction,
  SectionImportResult,
} from "@/lib/excel/sections"

const NETWORK_ERROR = "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng."
const XLSX_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

async function readBody(response: Response) {
  return (await response
    .json()
    .catch(() => null)) as ApiResponseBody<SectionImportResult> | null
}

function save(blob: Blob, fileName: string) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}

export function SectionExcelActions({
  apiUrl,
  section,
  getIds,
  onImported,
}: {
  /** e.g. "/api/doi-tuong" */
  apiUrl: string
  /** e.g. "ma_tuy" */
  section: string
  /** Ids of the rows that match the current filters, in table order. */
  getIds: () => string[]
  onImported: () => Promise<void>
}) {
  const url = `${apiUrl}/excel/${section}`
  const fileName = `${apiUrl.split("/").pop()}-${section.replace(/_/g, "-")}`

  const [importing, setImporting] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Question from the server about rows that already exist. */
  const [duplicates, setDuplicates] = useState<string | null>(null)
  const [result, setResult] = useState<SectionImportResult | null>(null)

  async function download(request: () => Promise<Response>, name: string) {
    try {
      const response = await request()
      if (!response.ok) {
        const body = await readBody(response)
        toast.error(body?.message ?? "Không tải được tệp Excel")
        return
      }
      save(await response.blob(), name)
    } catch {
      toast.error(NETWORK_ERROR)
    }
  }

  async function upload(action: DuplicateAction | null) {
    if (!file) {
      setError("Vui lòng chọn tệp Excel")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const form = new FormData()
      form.set("file", file)
      if (action) form.set("duplicates", action)
      const response = await fetch(url, { method: "POST", body: form })
      const body = await readBody(response)
      if (body?.errors?._confirm?.[0]) {
        setDuplicates(body.errors._confirm[0])
        return
      }
      setDuplicates(null)
      if (!response.ok || !body?.success || !body.data) {
        setError(body?.message ?? "Không nhập được tệp Excel")
        return
      }
      setResult(body.data)
      await onImported()
    } catch {
      setError(NETWORK_ERROR)
    } finally {
      setBusy(false)
    }
  }

  function downloadErrors(content: string) {
    const bytes = Uint8Array.from(atob(content), (char) => char.charCodeAt(0))
    save(new Blob([bytes], { type: XLSX_TYPE }), `dong-loi-${fileName}.xlsx`)
  }

  function close() {
    setImporting(false)
    setFile(null)
    setError(null)
    setDuplicates(null)
    setResult(null)
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => download(() => fetch(url), `mau-nhap-${fileName}.xlsx`)}
      >
        <FileSpreadsheet className="h-4 w-4" />
        <span className="hidden lg:block">Tải tệp mẫu</span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => setImporting(true)}
      >
        <Upload className="h-4 w-4" />
        <span className="hidden lg:block">Nhập Excel</span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() =>
          download(
            () =>
              fetch(`${url}/export`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: getIds() }),
              }),
            `${fileName}.xlsx`
          )
        }
      >
        <Download className="h-4 w-4" />
        <span className="hidden lg:block">Xuất Excel</span>
      </Button>

      {importing ? (
        <Dialog open onOpenChange={(open) => (open || busy ? null : close())}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
            <DialogHeader>
              <DialogTitle>
                {result ? "Kết quả nhập" : "Nhập từ Excel"}
              </DialogTitle>
              <DialogDescription>
                {result
                  ? "Các dòng hợp lệ đã được xử lý."
                  : "Tệp .xlsx theo mẫu của mục này, tối đa 500 dòng. Dòng lỗi được bỏ qua, các dòng hợp lệ vẫn được nhập."}
              </DialogDescription>
            </DialogHeader>

            {result ? (
              <div className="space-y-4 text-sm">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <dt>Tổng số dòng</dt>
                  <dd className="font-medium">{result.total}</dd>
                  <dt>Thành công</dt>
                  <dd className="font-medium">
                    {result.created + result.updated} (thêm mới{" "}
                    {result.created}, cập nhật {result.updated})
                  </dd>
                  <dt>Bỏ qua do trùng</dt>
                  <dd className="font-medium">{result.skipped}</dd>
                  <dt>Thất bại</dt>
                  <dd className="font-medium">{result.failed}</dd>
                </dl>
                {result.errors.length > 0 ? (
                  <ul
                    role="alert"
                    className="max-h-60 list-disc space-y-1 overflow-y-auto pl-5 text-destructive"
                  >
                    {result.errors.map((item) => (
                      <li key={item.row}>
                        Dòng {item.row}: {item.message}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="flex justify-end gap-2">
                  {result.errorFile ? (
                    <Button
                      variant="outline"
                      onClick={() => downloadErrors(result.errorFile!)}
                    >
                      Tải các dòng lỗi
                    </Button>
                  ) : null}
                  <Button onClick={close}>Đóng</Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  void upload(null)
                }}
                className="space-y-4"
              >
                <Input
                  type="file"
                  accept=".xlsx"
                  aria-label="Tệp Excel"
                  disabled={busy}
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null)
                    setError(null)
                    setDuplicates(null)
                  }}
                />
                {error ? (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
                {duplicates ? (
                  <p role="alert" className="text-sm">
                    {duplicates} Bạn muốn bỏ qua hay cập nhật? Khi cập nhật, ô
                    để trống giữ nguyên dữ liệu đang có.
                  </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={close}
                    disabled={busy}
                  >
                    Hủy
                  </Button>
                  {duplicates ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => upload("skip")}
                      >
                        Bỏ qua dòng trùng
                      </Button>
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={() => upload("update")}
                      >
                        Cập nhật dòng trùng
                      </Button>
                    </>
                  ) : (
                    <Button type="submit" disabled={busy}>
                      {busy ? "Đang nhập..." : "Nhập"}
                    </Button>
                  )}
                </div>
              </form>
            )}
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}
