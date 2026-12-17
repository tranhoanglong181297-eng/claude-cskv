"use client"

import type { Table } from "@tanstack/react-table"
import { RefreshCcw } from "lucide-react"

import { OptionLabel } from "@/components/records/option-label"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MultiSelect } from "@/components/ui/multi-select"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { DataTableViewOptions } from "./view-options"

export type FilterOption = {
  value: string
  label: string
  /** Badge colors; options without it render as plain text. */
  className?: string
}

export type SelectFilter = {
  columnId: string
  /** Label of the "no filter" option, e.g. "Tất cả trạng thái". */
  allLabel: string
  options: readonly FilterOption[]
  /** Pick several values; the column's filterFn then receives a list. */
  multiple?: { noun: string; maxNames?: number }
  /** Query parameter name, if it differs from the column id. */
  param?: string
}

export type SearchFilter = { columnId: string; placeholder: string }

interface DataTableToolbarProps<TData> {
  table: Table<TData>
  filters?: SelectFilter[]
  search?: SearchFilter
  actions?: React.ReactNode
}

const ALL = "__all__"

export function DataTableToolbar<TData>({
  table,
  filters = [],
  search,
  actions,
}: DataTableToolbarProps<TData>) {
  const isFiltered = table.getState().columnFilters.length > 0

  return (
    <div className="space-y-3">
      {filters.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {filters.map((filter) => {
            const column = table.getColumn(filter.columnId)
            if (filter.multiple) {
              return (
                <MultiSelect
                  key={filter.columnId}
                  options={filter.options}
                  value={(column?.getFilterValue() as string[]) ?? []}
                  onChange={(value) => column?.setFilterValue(value)}
                  emptyLabel={filter.allLabel}
                  noun={filter.multiple.noun}
                  maxNames={filter.multiple.maxNames}
                  className="w-full"
                />
              )
            }
            return (
              <Select
                key={filter.columnId}
                value={(column?.getFilterValue() as string) ?? ALL}
                onValueChange={(value) =>
                  column?.setFilterValue(value === ALL ? undefined : value)
                }
              >
                <SelectTrigger
                  className="w-full cursor-pointer"
                  aria-label={filter.allLabel}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{filter.allLabel}</SelectItem>
                  {filter.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <OptionLabel option={option} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-1 items-center gap-2">
          {search ? (
            <Input
              placeholder={search.placeholder}
              value={
                (table.getColumn(search.columnId)?.getFilterValue() as string) ??
                ""
              }
              onChange={(event) =>
                table
                  .getColumn(search.columnId)
                  ?.setFilterValue(event.target.value)
              }
              className="w-[200px] lg:w-[300px]"
            />
          ) : null}
          <Button
            variant="outline"
            className="cursor-pointer px-3"
            onClick={() => table.setColumnFilters([])}
            disabled={!isFiltered}
          >
            <RefreshCcw className="h-4 w-4" />
            <span className="hidden lg:block">Xóa bộ lọc</span>
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
          {actions}
        </div>
      </div>
    </div>
  )
}
