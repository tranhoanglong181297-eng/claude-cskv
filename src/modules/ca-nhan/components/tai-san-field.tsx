"use client"

import { useState } from "react"
import { Copy, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/records/confirm-dialog"
import type { ListItem } from "@/components/records/list-field"
import type { CustomFieldProps } from "@/components/records/record-form-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api/client"
import { formatMoney, labelOf } from "@/lib/format"
import { maskMoneyInput, parseMoney } from "@/lib/money-input"

import { keKhaiService } from "../services/ca-nhan-services"
import { previousDeclaration } from "../services/ke-khai-compare"
import type { KeKhai, TaiSan } from "../services/types/tai-san-types"

type Option = { value: string; label: string }

const total = (rows: ListItem[]) =>
  rows.reduce((sum, row) => sum + (parseMoney(row.giaTri ?? "") ?? 0), 0)

/** The asset rows of one declaration. */
export function TaiSanField({
  nhomOptions,
  id,
  label,
  value: rows,
  viewing,
  record,
  values,
  onChange,
  onError,
}: CustomFieldProps & { nhomOptions: Option[] }) {
  const [source, setSource] = useState<KeKhai | null>(null)
  const [copying, setCopying] = useState(false)

  if (viewing) return <TaiSanList {...{ label, nhomOptions }} rows={rows} />

  const change = (index: number, name: string, value: string) =>
    onChange(
      rows.map((row, i) => (i === index ? { ...row, [name]: value } : row))
    )

  function copyFrom(declaration: KeKhai) {
    onChange((declaration.taiSan ?? []) as unknown as ListItem[])
    toast.success(
      `Đã sao chép ${declaration.taiSan?.length ?? 0} tài sản từ năm ${declaration.nam}`
    )
  }

  async function handleCopy() {
    const year = Number(values.nam)
    if (!/^\d{4}$/.test(String(values.nam))) {
      return onError("Nhập năm kê khai trước khi sao chép")
    }
    setCopying(true)
    try {
      const { data } = await keKhaiService.list()
      const found = previousDeclaration(
        data.filter((item) => item.id !== record.id),
        year
      )
      if (!found) onError(`Chưa có bản kê khai nào trước năm ${year}`)
      else if (!found.taiSan?.length) {
        onError(`Bản kê khai năm ${found.nam} không có tài sản nào`)
      } else if (rows.length > 0) setSource(found)
      else copyFrom(found)
    } catch (error) {
      onError(getErrorMessage(error))
    } finally {
      setCopying(false)
    }
  }

  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="cursor-pointer"
          disabled={copying}
          onClick={handleCopy}
        >
          <Copy className="h-4 w-4" />
          Sao chép từ năm trước
        </Button>
      </div>

      {rows.map((row, index) => {
        const inputId = (name: string) => `${id}-${index}-${name}`
        const input = (name: keyof TaiSan, title: string, maxLength: number) => (
          <div className="space-y-2">
            <Label htmlFor={inputId(name)}>{title}</Label>
            <Input
              id={inputId(name)}
              value={row[name] ?? ""}
              maxLength={maxLength}
              onChange={(event) => change(index, name, event.target.value)}
            />
          </div>
        )
        return (
          <div key={index} className="space-y-3 rounded-md border p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Tài sản {index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 cursor-pointer"
                aria-label={`Xóa tài sản ${index + 1}`}
                title="Xóa tài sản này"
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={inputId("nhom")}>Nhóm tài sản *</Label>
                <Select
                  value={row.nhom ?? ""}
                  onValueChange={(next) => change(index, "nhom", next)}
                >
                  <SelectTrigger id={inputId("nhom")} className="w-full">
                    <SelectValue placeholder="Chọn nhóm" />
                  </SelectTrigger>
                  <SelectContent>
                    {nhomOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={inputId("giaTri")}>Giá trị (đồng)</Label>
                <Input
                  id={inputId("giaTri")}
                  inputMode="numeric"
                  value={maskMoneyInput(String(row.giaTri ?? ""))}
                  onChange={(event) =>
                    change(index, "giaTri", maskMoneyInput(event.target.value))
                  }
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor={inputId("moTa")}>Mô tả *</Label>
                <Textarea
                  id={inputId("moTa")}
                  value={row.moTa ?? ""}
                  maxLength={1000}
                  onChange={(event) => change(index, "moTa", event.target.value)}
                />
              </div>
              {input("nguoiDungTen", "Người đứng tên", 200)}
              {input("giayTo", "Giấy tờ chứng nhận", 500)}
              <div className="md:col-span-2">
                {input("ghiChu", "Ghi chú", 1000)}
              </div>
            </div>
          </div>
        )
      })}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          id={id}
          type="button"
          variant="outline"
          size="sm"
          className="cursor-pointer"
          onClick={() => onChange([...rows, {}])}
        >
          <Plus className="h-4 w-4" />
          Thêm tài sản
        </Button>
        <p className="text-sm font-medium">
          Tổng giá trị: {formatMoney(total(rows)) || "0 đ"}
        </p>
      </div>

      {source ? (
        <ConfirmDialog
          title="Thay danh sách tài sản?"
          description={`${rows.length} tài sản đang nhập sẽ được thay bằng ${source.taiSan!.length} tài sản của năm ${source.nam}.`}
          confirmLabel="Thay thế"
          onConfirm={async () => copyFrom(source)}
          onClose={() => setSource(null)}
        />
      ) : null}
    </fieldset>
  )
}

function TaiSanList({
  label,
  nhomOptions,
  rows,
}: {
  label: string
  nhomOptions: Option[]
  rows: ListItem[]
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : (
        <ol className="list-decimal space-y-3 pl-5 text-sm">
          {rows.map((row, index) => (
            <li key={index} className="break-words">
              <p className="font-medium">
                {labelOf(nhomOptions, row.nhom)}: {row.moTa}
              </p>
              {(
                [
                  ["Giá trị", formatMoney(row.giaTri)],
                  ["Người đứng tên", row.nguoiDungTen],
                  ["Giấy tờ chứng nhận", row.giayTo],
                  ["Ghi chú", row.ghiChu],
                ] as const
              ).map(([title, text]) => (
                <p key={title}>
                  <span className="text-muted-foreground">{title}: </span>
                  {text || "—"}
                </p>
              ))}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
