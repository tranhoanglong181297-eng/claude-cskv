import { parseKhuPhoList } from "@/config/khu-pho"

export type SearchParams = Record<string, string | string[] | undefined>

/**
 * Turn known, valid query parameters into table column filters. The query
 * parameter name equals the column id; unknown values are ignored. `khuPho`
 * takes a list ("a,b"), matching its multi-select filter. A `null` list
 * accepts any value: record types may include ones found only in the data.
 */
export function toColumnFilters(
  params: SearchParams,
  allowed: Record<string, readonly { value: string }[] | null>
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
        const selected = options
          ? options.map((o) => o.value).filter((v) => list.includes(v))
          : list.filter(Boolean)
        return selected.length > 0 ? [{ id, value: selected }] : []
      }
      const valid = options
        ? options.some((option) => option.value === value)
        : typeof value === "string" && value !== ""
      return valid
        ? [{ id, value: value as string }]
        : []
    }
  )
}
