"use client"

import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ListItem } from "@/components/records/list-field"
import { normalizePhone } from "@/lib/phone"

const text = (value: unknown) => (typeof value === "string" ? value : "")

/** Whether a row is wrong, in the same way the schema reports it. */
function problemOf(row: ListItem, rows: ListItem[], index: number) {
  const number = text(row.so).trim()
  if (!number) return text(row.ghiChu).trim() !== ""
  const normalized = normalizePhone(number)
  if (!normalized) return true
  return rows.some(
    (other, i) =>
      i < index && normalizePhone(text(other.so)) === normalized
  )
}

/**
 * Phone numbers with a note each (whose number it is). The note sits next to
 * the number, and wraps below it on narrow screens. A typed number is shown in
 * the 0xxxxxxxxx form when the input loses focus.
 */
export function PhoneListField({
  id,
  label,
  rows,
  invalid,
  onChange,
}: {
  id: string
  label: string
  rows: ListItem[]
  invalid?: boolean
  onChange: (rows: ListItem[]) => void
}) {
  const update = (index: number, patch: ListItem) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {rows.map((row, index) => {
        const wrong = invalid && problemOf(row, rows, index)
        return (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]"
          >
            <Input
              id={`${id}-${index}-so`}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="SĐT"
              aria-label={`SĐT ${index + 1}`}
              aria-invalid={wrong || undefined}
              value={text(row.so)}
              onChange={(event) => update(index, { so: event.target.value })}
              onBlur={() => {
                const normalized = normalizePhone(text(row.so))
                if (normalized && normalized !== row.so) {
                  update(index, { so: normalized })
                }
              }}
            />
            <Input
              id={`${id}-${index}-ghiChu`}
              className="order-3 col-span-2 sm:order-none sm:col-span-1"
              maxLength={100}
              placeholder="Ghi chú (bản thân, vợ, cha, mẹ...)"
              aria-label={`Ghi chú SĐT ${index + 1}`}
              aria-invalid={wrong || undefined}
              value={text(row.ghiChu)}
              onChange={(event) =>
                update(index, { ghiChu: event.target.value })
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="cursor-pointer"
              aria-label={`Xóa số điện thoại ${index + 1}`}
              title="Xóa số điện thoại này"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => onChange([...rows, { so: "", ghiChu: "" }])}
      >
        <Plus className="h-4 w-4" />
        Thêm số điện thoại
      </Button>
    </fieldset>
  )
}

/** Read-only list: the number, with its note beside it. */
export function PhoneListView({
  label,
  rows,
}: {
  label: string
  rows: ListItem[]
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {rows.map((row, index) => (
            <li key={index} className="break-words">
              <span className="font-medium">{text(row.so)}</span>
              {text(row.ghiChu) ? (
                <span className="text-muted-foreground">
                  {" "}
                  ({text(row.ghiChu)})
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
