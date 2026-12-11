export type SearchParams = Record<string, string | string[] | undefined>

/**
 * Turn known, valid query parameters into table column filters. The query
 * parameter name equals the column id; unknown values are ignored.
 */
export function toColumnFilters(
  params: SearchParams,
  allowed: Record<string, readonly { value: string }[]>
): { id: string; value: string }[] {
  return Object.entries(allowed).flatMap(([id, options]) => {
    const value = params[id]
    return options.some((option) => option.value === value)
      ? [{ id, value: value as string }]
      : []
  })
}
