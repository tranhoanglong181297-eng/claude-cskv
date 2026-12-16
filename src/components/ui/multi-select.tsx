"use client"

import { ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type MultiSelectOption = { value: string; label: string }

/** Lower case without diacritics, so "phu duc" finds "Phú Đức". */
const searchText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("vi")
    .replace(/đ/g, "d")
    .trim()

const matches = (label: string, query: string) =>
  searchText(label).includes(searchText(query)) ? 1 : 0

export function MultiSelect({
  options,
  value,
  onChange,
  emptyLabel,
  noun,
  maxNames = 2,
  className,
}: {
  options: readonly MultiSelectOption[]
  value: readonly string[]
  /** Receives the selected values in the order of `options`. */
  onChange: (value: string[]) => void
  /** Button label when nothing is selected, which means "no filtering". */
  emptyLabel: string
  /** Lower-case noun of the options, e.g. "khu phố". */
  noun: string
  /** Up to this many names are listed; more shows "Đã chọn N …". */
  maxNames?: number
  className?: string
}) {
  const selected = options.filter((option) => value.includes(option.value))
  const label =
    selected.length === 0
      ? emptyLabel
      : selected.length <= maxNames
        ? selected.map((option) => option.label).join(", ")
        : `Đã chọn ${selected.length} ${noun}`

  function toggle(target: string) {
    onChange(
      options
        .map((option) => option.value)
        .filter((v) => value.includes(v) !== (v === target))
    )
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn("cursor-pointer justify-between font-normal", className)}
          aria-label={`Lọc theo ${noun}: ${label}`}
        >
          <span className="truncate">{label}</span>
          <ChevronDown className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-[220px] p-0"
      >
        <Command filter={matches}>
          <CommandInput placeholder={`Tìm ${noun}...`} />
          <div className="flex justify-between border-b p-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="cursor-pointer"
              onClick={() => onChange(options.map((option) => option.value))}
              disabled={selected.length === options.length}
            >
              Chọn tất cả
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="cursor-pointer"
              onClick={() => onChange([])}
              disabled={selected.length === 0}
            >
              Bỏ chọn
            </Button>
          </div>
          <CommandList className="p-1">
            <CommandEmpty>Không tìm thấy {noun}.</CommandEmpty>
            {options.map((option) => {
              const checked = value.includes(option.value)
              return (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => toggle(option.value)}
                  aria-checked={checked}
                  className="cursor-pointer"
                >
                  {/* Display only: the whole row is the control. */}
                  <Checkbox
                    checked={checked}
                    tabIndex={-1}
                    aria-hidden
                    className="pointer-events-none [&_svg]:text-primary-foreground!"
                  />
                  {option.label}
                </CommandItem>
              )
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
