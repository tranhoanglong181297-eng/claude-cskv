"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import {
  functionalUpdate,
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  type Table,
  type VisibilityState,
} from "@tanstack/react-table"

import { usePreferenceStore } from "@/components/preferences/preferences-provider"
import {
  PAGE_SIZES,
  filtersFromQuery,
  filtersToQuery,
  mergeQuery,
  restoreFilters,
  restoreSorting,
  restoreVisibility,
  type FilterSpec,
} from "@/lib/preferences/table-state"

export type TableViewOptions = {
  /** Preference key; without it the table state is not saved. */
  persistKey?: string
  columnIds: string[]
  filterSpecs: FilterSpec[]
  defaultFilters?: ColumnFiltersState
  defaultSorting?: SortingState
  defaultVisibility?: VisibilityState
  /** Mirror the filters in the query string and let it override them. */
  syncUrl?: boolean
}

type Saved = {
  filters?: unknown
  sorting?: unknown
  visibility?: unknown
  pageSize?: unknown
  pageIndex?: unknown
}

function replaceQuery(query: string) {
  const url = new URL(window.location.href)
  url.search = query
  window.history.replaceState(window.history.state, "", url)
}

/**
 * Controlled TanStack table state, restored from and saved to the user's
 * preferences. Mount the table only once its data (and so the valid filter
 * values) is known: the saved state is read on the first render.
 */
export function useTableViewState({
  persistKey,
  columnIds,
  filterSpecs,
  defaultFilters = [],
  defaultSorting = [],
  defaultVisibility = {},
  syncUrl = false,
}: TableViewOptions) {
  const store = usePreferenceStore()
  const query = useSearchParams().toString()
  const url = syncUrl && Boolean(persistKey)

  function read(search: string) {
    const saved = (persistKey ? store.get(persistKey) : undefined) as
      | Saved
      | undefined
    const savedFilters = restoreFilters(
      saved?.filters,
      filterSpecs,
      defaultFilters
    )
    const fromUrl = url
      ? filtersFromQuery(search, filterSpecs, defaultFilters, savedFilters)
      : null
    const pageSize = PAGE_SIZES.includes(saved?.pageSize as number)
      ? (saved!.pageSize as number)
      : PAGE_SIZES[0]
    const pageIndex = saved?.pageIndex
    return {
      /** The URL asked for another view; do not save its page number. */
      visiting: fromUrl !== null,
      filters: fromUrl ?? savedFilters,
      sorting: restoreSorting(saved?.sorting, columnIds, defaultSorting),
      visibility: restoreVisibility(
        saved?.visibility,
        columnIds,
        defaultVisibility
      ),
      pagination: {
        pageSize,
        pageIndex:
          !fromUrl && Number.isInteger(pageIndex) && (pageIndex as number) > 0
            ? (pageIndex as number)
            : 0,
      },
    }
  }

  const [state, setState] = React.useState(() =>
    read(typeof window === "undefined" ? "" : window.location.search)
  )
  // Callbacks may run several times before the next render.
  const latest = React.useRef(state)
  const commit = (next: typeof state) => {
    latest.current = next
    setState(next)
  }
  const save = (fields: Saved) => {
    if (persistKey) store.patch(persistKey, fields)
  }

  // The query string this hook last wrote, and the last one it has seen.
  const written = React.useRef<string | null>(null)
  const seen = React.useRef(query)

  const writeUrl = (filters: ColumnFiltersState) => {
    if (!url) return
    const current = new URLSearchParams(window.location.search).toString()
    const next = mergeQuery(
      current,
      filtersToQuery(filters, filterSpecs, defaultFilters),
      filterSpecs
    )
    if (next === current) return
    written.current = next
    replaceQuery(next)
  }

  // Show the restored filters in the address bar.
  React.useEffect(() => {
    if (!latest.current.visiting) writeUrl(latest.current.filters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A menu or dashboard link to this same page changes only the query string.
  React.useEffect(() => {
    if (query === seen.current) return
    seen.current = query
    if (!url || query === written.current) return
    // Someone else changed the URL: what was written before no longer counts.
    written.current = null
    const next = read(query)
    commit(next)
    if (!next.visiting) writeUrl(next.filters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const current = latest.current
    const filters = functionalUpdate(updater, current.filters)
    const pagination = { ...current.pagination, pageIndex: 0 }
    commit({ ...current, visiting: false, filters, pagination })
    save({
      filters: filters.filter(
        ({ id }) => !filterSpecs.some((spec) => spec.id === id && spec.transient)
      ),
      pageIndex: 0,
    })
    writeUrl(filters)
  }

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    const current = latest.current
    const sorting = functionalUpdate(updater, current.sorting)
    const pagination = { ...current.pagination, pageIndex: 0 }
    commit({ ...current, sorting, pagination })
    save(current.visiting ? { sorting } : { sorting, pageIndex: 0 })
  }

  const onColumnVisibilityChange: OnChangeFn<VisibilityState> = (updater) => {
    const current = latest.current
    const visibility = functionalUpdate(updater, current.visibility)
    commit({ ...current, visibility })
    save({ visibility })
  }

  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const current = latest.current
    const pagination = functionalUpdate(updater, current.pagination)
    const { pageIndex, pageSize } = pagination
    if (
      pageIndex === current.pagination.pageIndex &&
      pageSize === current.pagination.pageSize
    ) {
      return
    }
    commit({ ...current, pagination })
    save(current.visiting ? { pageSize } : { pageSize, pageIndex })
  }

  return {
    state: {
      columnFilters: state.filters,
      sorting: state.sorting,
      columnVisibility: state.visibility,
      pagination: state.pagination,
    },
    onColumnFiltersChange,
    onSortingChange,
    onColumnVisibilityChange,
    onPaginationChange,
    // Keep the page when records are reloaded.
    autoResetPageIndex: false,
  }
}

/** An edited record can drop out of the filters and empty the last page. */
export function useLastPageClamp<TData>(table: Table<TData>) {
  const { pageIndex } = table.getState().pagination
  const lastPage = Math.max(table.getPageCount() - 1, 0)
  // Not while there is no data at all: a failed load must keep the saved page.
  const hasData = table.getCoreRowModel().rows.length > 0
  React.useEffect(() => {
    if (hasData && pageIndex > lastPage) table.setPageIndex(lastPage)
  }, [table, hasData, pageIndex, lastPage])
}

/** Column ids as TanStack derives them from the definitions. */
export function columnIdsOf(columns: readonly object[]): string[] {
  return columns.flatMap((column) => {
    const { id, accessorKey } = column as { id?: string; accessorKey?: string }
    const value = id ?? accessorKey
    return value ? [value] : []
  })
}
