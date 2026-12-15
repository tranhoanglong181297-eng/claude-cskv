"use client"

import { X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import type { FilterOption } from "@/components/data-table/toolbar"

/**
 * Multi-select: a checkbox list, with the chosen options also shown as
 * removable tags. Values are kept in the order of the options.
 */
export function MultiCheckField({
  id,
  label,
  required,
  options,
  selected,
  invalid,
  onChange,
}: {
  id: string
  label: string
  required?: boolean
  options: readonly FilterOption[]
  selected: string[]
  invalid?: boolean
  onChange: (selected: string[]) => void
}) {
  function set(value: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(value)
    else next.delete(value)
    onChange(options.map((o) => o.value).filter((v) => next.has(v)))
  }

  return (
    <div className="space-y-2">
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
                checked={selected.includes(option.value)}
                onCheckedChange={(checked) => set(option.value, checked === true)}
              />
              <Label htmlFor={checkId} className="cursor-pointer font-normal">
                {option.label}
              </Label>
            </div>
          )
        })}
      </div>
      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {selected.map((value) => {
            const name = options.find((o) => o.value === value)?.label ?? value
            return (
              <Badge key={value} variant="secondary" className="gap-1">
                {name}
                <button
                  type="button"
                  className="cursor-pointer"
                  aria-label={`Bỏ chọn ${name}`}
                  onClick={() => set(value, false)}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/** Read-only: the chosen options as badges. */
export function MultiCheckView({
  label,
  options,
  selected,
}: {
  label: string
  options: readonly FilterOption[]
  selected: string[]
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {selected.length === 0 ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : (
        <div className="flex flex-wrap gap-1">
          {selected.map((value) => (
            <Badge key={value} variant="secondary">
              {options.find((o) => o.value === value)?.label ?? value}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
