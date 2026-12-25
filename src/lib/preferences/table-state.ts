/**
 * Pure rules for a table's saved view: which saved or URL values are still
 * valid, and how filters map to query parameters.
 */
import type {
  ColumnFiltersState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table"

/** Query value meaning "this filter shows everything". */
export const ALL_PARAM = "tat-ca"

export const PAGE_SIZES = [10, 20, 30, 40, 50]

export type FilterSpec = {
  id: string
  /** Free text: saved, but kept out of the URL (names are personal data). */
  search?: boolean
  /** Neither saved nor put in the URL (the values are private). */
  transient?: boolean
  /** The filter value is a list. */
  multiple?: boolean
  /** Allowed values; unused for search. */
  values?: readonly string[]
  /** Query parameter name, if it differs from the column id. */
  param?: string
}

type Filter = ColumnFiltersState[number]

/** The part of a value that is still valid, or undefined. */
function validValue(spec: FilterSpec, value: unknown) {
  if (spec.search) {
    return typeof value === "string" && value !== "" ? value : undefined
  }
  const allowed = (v: unknown) => spec.values?.includes(v as string) ?? false
  if (spec.multiple) {
    const list = Array.isArray(value) ? value.filter(allowed) : []
    return list.length > 0 ? list : undefined
  }
  return allowed(value) ? value : undefined
}

const find = (filters: ColumnFiltersState, id: string) =>
  filters.find((filter) => filter.id === id)

/**
 * Saved filters that are still valid. `undefined` means nothing was saved, so
 * the page defaults apply; an empty list means the user cleared everything.
 */
export function restoreFilters(
  saved: unknown,
  specs: FilterSpec[],
  defaults: ColumnFiltersState
): ColumnFiltersState {
  if (!Array.isArray(saved)) return defaults
  return specs.flatMap((spec): Filter[] => {
    const filter = find(saved as ColumnFiltersState, spec.id)
    if (!filter) return []
    const value = validValue(spec, filter.value)
    if (value !== undefined) return [{ id: spec.id, value }]
    // The saved choice no longer exists: fall back for this column only.
    const fallback = find(defaults, spec.id)
    return fallback ? [fallback] : []
  })
}

const paramName = (spec: FilterSpec) => spec.param ?? spec.id
const urlSpecs = (specs: FilterSpec[]) =>
  specs.filter((spec) => !spec.search && !spec.transient)
const text = (value: unknown) => [value].flat().join(",")

/** The query string that describes these filters (search excluded). */
export function filtersToQuery(
  filters: ColumnFiltersState,
  specs: FilterSpec[],
  defaults: ColumnFiltersState
): URLSearchParams {
  const query = new URLSearchParams()
  for (const spec of urlSpecs(specs)) {
    const filter = find(filters, spec.id)
    const fallback = find(defaults, spec.id)
    if (!filter) {
      if (fallback) query.set(paramName(spec), ALL_PARAM)
    } else if (!fallback || text(fallback.value) !== text(filter.value)) {
      query.set(paramName(spec), text(filter.value))
    }
  }
  return query
}

/** Replace the filter parameters of `current`, keeping any other ones. */
export function mergeQuery(
  current: string,
  filters: URLSearchParams,
  specs: FilterSpec[]
): string {
  const query = new URLSearchParams(current)
  for (const spec of urlSpecs(specs)) query.delete(paramName(spec))
  for (const [key, value] of filters) query.set(key, value)
  return query.toString()
}

/**
 * The view asked for by the URL, or null to use the saved one: no filter
 * parameter, only unknown values, or a URL that just mirrors the saved view.
 */
export function filtersFromQuery(
  current: string,
  specs: FilterSpec[],
  defaults: ColumnFiltersState,
  saved: ColumnFiltersState
): ColumnFiltersState | null {
  const params = new URLSearchParams(current)
  const asked = new URLSearchParams()
  let filters = [...defaults]

  for (const spec of urlSpecs(specs)) {
    const name = paramName(spec)
    const raw = params.getAll(name).join(",")
    if (!raw) continue
    const value =
      raw === ALL_PARAM
        ? undefined
        : validValue(spec, spec.multiple ? raw.split(",") : raw)
    if (value === undefined && raw !== ALL_PARAM) continue
    asked.set(name, value === undefined ? ALL_PARAM : text(value))
    filters = filters.filter((filter) => filter.id !== spec.id)
    if (value !== undefined) filters.push({ id: spec.id, value })
  }

  const mirror = filtersToQuery(saved, specs, defaults)
  asked.sort()
  mirror.sort()
  if (!asked.toString() || asked.toString() === mirror.toString()) return null
  return filters
}

export function restoreSorting(
  saved: unknown,
  columnIds: string[],
  defaults: SortingState
): SortingState {
  if (!Array.isArray(saved)) return defaults
  const valid = (saved as SortingState).filter(
    (sort) => columnIds.includes(sort?.id) && typeof sort.desc === "boolean"
  )
  return valid.length === 0 && saved.length > 0 ? defaults : valid
}

export function restoreVisibility(
  saved: unknown,
  columnIds: string[],
  defaults: VisibilityState
): VisibilityState {
  const result = { ...defaults }
  if (saved && typeof saved === "object") {
    for (const [id, visible] of Object.entries(saved)) {
      if (columnIds.includes(id) && typeof visible === "boolean") {
        result[id] = visible
      }
    }
  }
  return result
}
