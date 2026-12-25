"use client"

import { useRef } from "react"
import { Download, FileText, Trash2, Upload } from "lucide-react"

import type {
  CustomFieldProps,
  FormField,
} from "@/components/records/record-form-dialog"
import type { ListItem } from "@/components/records/list-field"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

import { CA_NHAN_API } from "../config"
import {
  TEP_MAX_BYTES,
  TEP_MAX_COUNT,
  TEP_SIZE_ERROR,
  TEP_TYPE_ERROR,
  TEP_TYPES,
  tepType,
  type TepInput,
} from "../services/types/tep-types"

const ACCEPT = Object.keys(TEP_TYPES)
  .map((extension) => `.${extension}`)
  .join(",")

const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

const readBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "")
    reader.onerror = () => reject(new Error("Không đọc được tệp"))
    reader.readAsDataURL(file)
  })

function TepField({
  slug,
  id,
  label,
  value,
  viewing,
  record,
  onChange,
  onError,
}: CustomFieldProps & { slug: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const files = value as unknown as TepInput[]
  const change = (next: TepInput[]) => onChange(next as unknown as ListItem[])

  async function handleFiles(picked: File[]) {
    if (files.length + picked.length > TEP_MAX_COUNT) {
      return onError(`Tối đa ${TEP_MAX_COUNT} tệp đính kèm`)
    }
    for (const file of picked) {
      if (!tepType(file.name)) return onError(`${file.name}: ${TEP_TYPE_ERROR}`)
      if (file.size > TEP_MAX_BYTES) {
        return onError(`${file.name}: ${TEP_SIZE_ERROR}`)
      }
      if (file.size === 0) return onError(`${file.name}: tệp rỗng`)
    }
    try {
      const added = await Promise.all(
        picked.map(async (file) => ({
          id: "",
          ten: file.name,
          kichThuoc: file.size,
          duLieu: await readBase64(file),
        }))
      )
      change([...files, ...added])
    } catch {
      onError("Không đọc được tệp")
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={viewing ? undefined : id}>{label}</Label>
      {files.length > 0 ? (
        <ul className="space-y-2">
          {files.map((file, index) => (
            <li
              key={file.id || `${file.ten}-${index}`}
              className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate" title={file.ten}>
                {file.ten}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {sizeLabel(file.kichThuoc)}
              </span>
              {file.id ? (
                <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                  <a
                    href={`${CA_NHAN_API}/${slug}/${record.id}/tep/${file.id}`}
                    download={file.ten}
                    aria-label={`Tải xuống ${file.ten}`}
                    title="Tải xuống"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </Button>
              ) : null}
              {viewing ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer"
                  aria-label={`Xóa ${file.ten}`}
                  title="Xóa tệp"
                  onClick={() => change(files.filter((item) => item !== file))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : viewing ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : null}
      {viewing ? null : (
        <>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? [])
              // Allow picking the same file again.
              event.target.value = ""
              if (picked.length > 0) void handleFiles(picked)
            }}
          />
          <Button
            id={id}
            type="button"
            variant="outline"
            size="sm"
            className="cursor-pointer"
            disabled={files.length >= TEP_MAX_COUNT}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            Chọn tệp
          </Button>
          <p className="text-xs text-muted-foreground">
            PDF, JPG, PNG, DOCX hoặc XLSX, mỗi tệp tối đa 5 MB, tối đa{" "}
            {TEP_MAX_COUNT} tệp.
          </p>
        </>
      )}
    </div>
  )
}

/** The attachments of a record of `/api/ca-nhan/<slug>`. */
export const tepField = (slug: string): FormField => ({
  name: "tepDinhKem",
  label: "Tệp đính kèm",
  type: "custom",
  render: (props) => <TepField slug={slug} {...props} />,
  wide: true,
})
