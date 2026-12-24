"use client"

import { useState } from "react"
import { X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FilterOption } from "@/components/data-table/toolbar"
import { ConfirmDialog } from "@/components/records/confirm-dialog"
import type { ListItem } from "@/components/records/list-field"
import { formatDate } from "@/lib/format"

export type OptionEntryField = {
  name: string
  label: string
  type: "text" | "date"
  maxLength?: number
}

/** The entry property holding the chosen option. */
const text = (value: unknown) => (typeof value === "string" ? value : "")

/** An entry with anything typed besides the option itself. */
function hasData(
  entry: ListItem,
  optionKey: string,
  fields: readonly OptionEntryField[]
) {
  return fields.some(
    (field) => field.name !== optionKey && text(entry[field.name]).trim() !== ""
  )
}

/**
 * Several options can be chosen at once (each only once); every chosen option
 * has its own group of inputs. Entries are kept in the order of the options.
 * Removing an option that already has data asks for confirmation first.
 */
export function OptionEntriesField({
  id,
  label,
  required,
  options,
  optionKey,
  entryFields,
  entries,
  invalid,
  onChange,
}: {
  id: string
  label: string
  required?: boolean
  options: readonly FilterOption[]
  optionKey: string
  entryFields: readonly OptionEntryField[]
  entries: ListItem[]
  invalid?: boolean
  onChange: (entries: ListItem[]) => void
}) {
  const [removing, setRemoving] = useState<string | null>(null)
  const chosen = new Set(entries.map((entry) => entry[optionKey]))

  const ordered = (list: ListItem[]) =>
    options.flatMap((option) =>
      list.filter((entry) => entry[optionKey] === option.value).slice(0, 1)
    )

  function remove(value: string) {
    onChange(entries.filter((entry) => entry[optionKey] !== value))
  }

  function toggle(value: string, checked: boolean) {
    if (checked) {
      if (!chosen.has(value)) onChange(ordered([...entries, { [optionKey]: value }]))
      return
    }
    const entry = entries.find((item) => item[optionKey] === value)
    if (entry && hasData(entry, optionKey, entryFields)) setRemoving(value)
    else remove(value)
  }

  const labelOf = (value: string) =>
    options.find((option) => option.value === value)?.label ?? value

  return (
    <div className="space-y-3">
      <Label id={`${id}-label`}>
        {label}
        {required ? " *" : ""}
      </Label>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        aria-invalid={invalid}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {options.map((option) => {
          const checkId = `${id}-${option.value}`
          return (
            <div key={option.value} className="flex items-center gap-2">
              <Checkbox
                id={checkId}
                checked={chosen.has(option.value)}
                onCheckedChange={(checked) =>
                  toggle(option.value, checked === true)
                }
              />
              <Label htmlFor={checkId} className="cursor-pointer font-normal">
                {option.label}
              </Label>
            </div>
          )
        })}
      </div>

      {entries.map((entry) => {
        const value = text(entry[optionKey])
        const name = labelOf(value)
        return (
          <div
            key={value}
            className="space-y-3 rounded-md border p-3"
            role="group"
            aria-label={name}
          >
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{name}</Badge>
              <button
                type="button"
                className="cursor-pointer text-muted-foreground hover:text-foreground"
                aria-label={`Bỏ chọn ${name}`}
                title={`Bỏ chọn ${name}`}
                onClick={() => toggle(value, false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {entryFields.map((field) => {
                const inputId = `${id}-${value}-${field.name}`
                return (
                  <div
                    key={field.name}
                    className={
                      field.type === "text" ? "space-y-2 sm:col-span-2" : "space-y-2"
                    }
                  >
                    <Label htmlFor={inputId}>{field.label}</Label>
                    <Input
                      id={inputId}
                      type={field.type}
                      maxLength={field.maxLength}
                      value={text(entry[field.name])}
                      onChange={(event) =>
                        onChange(
                          entries.map((other) =>
                            other[optionKey] === value
                              ? { ...other, [field.name]: event.target.value }
                              : other
                          )
                        )
                      }
                    />
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {removing ? (
        <ConfirmDialog
          title={`Bỏ chọn "${labelOf(removing)}"?`}
          description={`Các thông tin đã nhập của "${labelOf(removing)}" (từ ngày, đến ngày, số quyết định) sẽ bị xóa. Các mục khác được giữ nguyên.`}
          confirmLabel="Bỏ chọn"
          onConfirm={async () => remove(removing)}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </div>
  )
}

/** Read-only: one block per chosen option with the values that exist. */
export function OptionEntriesView({
  label,
  options,
  optionKey,
  entryFields,
  entries,
}: {
  label: string
  options: readonly FilterOption[]
  optionKey: string
  entryFields: readonly OptionEntryField[]
  entries: ListItem[]
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => {
            const value = text(entry[optionKey])
            return (
              <div
                key={value}
                className="space-y-1 rounded-md border p-3 text-sm"
              >
                <Badge variant="secondary">
                  {options.find((option) => option.value === value)?.label ??
                    value}
                </Badge>
                {entryFields.map((field) => {
                  const raw = text(entry[field.name])
                  return (
                    <p key={field.name} className="break-words">
                      <span className="text-muted-foreground">
                        {field.label}:{" "}
                      </span>
                      {raw ? (field.type === "date" ? formatDate(raw) : raw) : "—"}
                    </p>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
