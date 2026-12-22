"use client"

import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export type ListItem = Record<string, string>

/**
 * Entries drawn by this function (not null) are shown read-only: no inputs, no
 * delete button, and they are kept when the other entries change.
 */
export type ReadOnlyItem = (item: ListItem) => React.ReactNode | null
export type ListItemField = { name: string; label: string }

/** Repeatable group of text inputs; entries can be added and removed. */
export function ListField({
  id,
  label,
  itemFields,
  items: allItems,
  onChange: onChangeEditable,
  readOnlyItem,
}: {
  id: string
  label: string
  itemFields: readonly ListItemField[]
  items: ListItem[]
  onChange: (items: ListItem[]) => void
  readOnlyItem?: ReadOnlyItem
}) {
  const fixed = readOnlyItem
    ? allItems.filter((item) => readOnlyItem(item) !== null)
    : []
  const items = allItems.filter((item) => !fixed.includes(item))
  const onChange = (next: ListItem[]) => onChangeEditable([...next, ...fixed])
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {items.map((item, index) => (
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
          {itemFields.map((field) => {
            const inputId = `${id}-${index}-${field.name}`
            return (
              <div key={field.name} className="space-y-2">
                <Label htmlFor={inputId}>{field.label}</Label>
                <Input
                  id={inputId}
                  value={item[field.name] ?? ""}
                  onChange={(event) =>
                    onChange(
                      items.map((other, i) =>
                        i === index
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
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => onChange([...items, {}])}
      >
        <Plus className="h-4 w-4" />
        Thêm thông tin TA, TS
      </Button>
      {fixed.map((item, index) => (
        <div key={`fixed-${index}`}>{readOnlyItem!(item)}</div>
      ))}
    </fieldset>
  )
}

/** Read-only numbered list of the entries. */
export function ListView({
  label,
  itemFields,
  items: allItems,
  readOnlyItem,
}: {
  label: string
  itemFields: readonly ListItemField[]
  items: ListItem[]
  readOnlyItem?: ReadOnlyItem
}) {
  const fixed = readOnlyItem
    ? allItems.filter((item) => readOnlyItem(item) !== null)
    : []
  const items = allItems.filter((item) => !fixed.includes(item))
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : (
        <ol className="list-decimal space-y-3 pl-5 text-sm">
          {items.map((item, index) => (
            <li key={index}>
              {itemFields.map((field) => (
                <p key={field.name} className="break-words">
                  <span className="text-muted-foreground">{field.label}: </span>
                  {item[field.name] || "—"}
                </p>
              ))}
            </li>
          ))}
        </ol>
      )}
      {fixed.map((item, index) => (
        <div key={`fixed-${index}`}>{readOnlyItem!(item)}</div>
      ))}
    </div>
  )
}
