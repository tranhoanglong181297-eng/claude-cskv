"use client"

import { Plus, Trash2 } from "lucide-react"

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
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

export type EntryInput = {
  name: string
  label: string
  type?: "text" | "date" | "textarea" | "select"
  options?: readonly { value: string; label: string }[]
  /** Set by the server: shown, never typed. */
  readOnly?: boolean
}

/** Repeatable group of inputs. Values are plain texts. */
export function EntriesField({
  id,
  label,
  value: items,
  viewing,
  onChange,
  inputs,
  addLabel,
  newItem = {},
}: CustomFieldProps & {
  inputs: readonly EntryInput[]
  addLabel: string
  newItem?: Record<string, string>
}) {
  if (viewing) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium">{label}</p>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">—</p>
        ) : (
          <ol className="space-y-2">
            {items.map((item, index) => (
              <li key={index} className="rounded-md border p-3 text-sm">
                {inputs.map((input) => {
                  const raw = item[input.name] ?? ""
                  const text =
                    input.type === "date"
                      ? formatDate(raw)
                      : (input.options?.find((o) => o.value === raw)?.label ??
                        raw)
                  return (
                    <p
                      key={input.name}
                      className="break-words whitespace-pre-line"
                    >
                      <span className="text-muted-foreground">
                        {input.label}:{" "}
                      </span>
                      {text || "—"}
                    </p>
                  )
                })}
              </li>
            ))}
          </ol>
        )}
      </div>
    )
  }

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {items.map((item, index) => {
        const set = (name: string, next: string) =>
          onChange(
            items.map((other, i) =>
              i === index ? { ...other, [name]: next } : other
            )
          )
        return (
          <div key={index} className="space-y-3 rounded-md border p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Mục {index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 cursor-pointer"
                aria-label={`Xóa mục ${index + 1}`}
                title="Xóa mục này"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {inputs.map((input) => {
                const inputId = `${id}-${index}-${input.name}`
                const text = item[input.name] ?? ""
                // The author of a new entry is not known until it is saved.
                if (input.readOnly && !text) return null
                return (
                  <div
                    key={input.name}
                    className={cn(
                      "space-y-2",
                      input.type === "textarea" && "md:col-span-2"
                    )}
                  >
                    <Label htmlFor={inputId}>{input.label}</Label>
                    {input.type === "textarea" ? (
                      <Textarea
                        id={inputId}
                        value={text}
                        onChange={(event) =>
                          set(input.name, event.target.value)
                        }
                      />
                    ) : input.type === "select" ? (
                      <Select
                        value={text}
                        onValueChange={(next) => set(input.name, next)}
                      >
                        <SelectTrigger id={inputId} className="w-full">
                          <SelectValue placeholder="Chọn..." />
                        </SelectTrigger>
                        <SelectContent>
                          {input.options?.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={inputId}
                        type={input.type ?? "text"}
                        value={text}
                        readOnly={input.readOnly}
                        className={cn(input.readOnly && "bg-muted")}
                        onChange={(event) =>
                          set(input.name, event.target.value)
                        }
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
      <Button
        id={id}
        type="button"
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => onChange([...items, { ...newItem }])}
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </Button>
    </fieldset>
  )
}
