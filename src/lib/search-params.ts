import { parseKhuPhoList } from "@/config/khu-pho"

export type SearchParams = Record<string, string | string[] | undefined>

/**
 * Turn known, valid query parameters into table column filters. The query
 * parameter name equals the column id; unknown values are ignored. `khuPho`
 * takes a list ("a,b"), matching its multi-select filter.
 */
export function toColumnFilters(
  params: SearchParams,
  allowed: Record<string, readonly { value: string }[]>
): { id: string; value: string | string[] }[] {
  return Object.entries(allowed).flatMap(
    ([id, options]): { id: string; value: string | string[] }[] => {
      const value = params[id]
      if (id === "khuPho") {
        const { selected } = parseKhuPhoList(value)
        return selected.length > 0 ? [{ id, value: selected }] : []
      }
      if (id === "loaiNganhAntt") {
        const list = (Array.isArray(value) ? value : [value ?? ""]).flatMap(
          (v) => v.split(",")
        )
        const selected = options.map((o) => o.value).filter((v) => list.includes(v))
        return selected.length > 0 ? [{ id, value: selected }] : []
      }
      return options.some((option) => option.value === value)
        ? [{ id, value: value as string }]
        : []
    }
  )
}
