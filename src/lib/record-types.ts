// Which type(s) a record belongs to. Shared by the dashboard blocks and the
// list filters, so that a block and the list it opens always match.

export const UNCLASSIFIED = "chua_phan_loai"
export const UNCLASSIFIED_OPTION = {
  value: UNCLASSIFIED,
  label: "Chưa phân loại",
}

export type TypeOption = { value: string; label: string }

/**
 * The known types (kept even without records), then any other value found in
 * the data, then "unclassified".
 */
export function typeOptions(
  known: readonly TypeOption[],
  found: string[]
): TypeOption[] {
  const listed = new Set([...known.map((o) => o.value), UNCLASSIFIED])
  return [
    ...known,
    ...[...new Set(found)]
      .filter((value) => !listed.has(value))
      .sort()
      .map((value) => ({ value, label: value })),
    UNCLASSIFIED_OPTION,
  ]
}

/** All types of a subject (a legacy single value counts as one type). */
export function doiTuongTypes(record: {
  loai?: readonly string[] | string | null
}): string[] {
  const list =
    typeof record.loai === "string" ? [record.loai] : [...(record.loai ?? [])]
  const types = list.filter(Boolean)
  return types.length ? types : [UNCLASSIFIED]
}

/**
 * Industries of a conditional business (possibly several). Other business
 * forms have none; a missing form or industry is "unclassified".
 */
export function nganhTypes(record: {
  loaiHinh?: string
  loaiNganhAntt?: string[] | null
}): string[] {
  if (!record.loaiHinh) return [UNCLASSIFIED]
  if (record.loaiHinh !== "co_dkantt") return []
  return record.loaiNganhAntt?.length ? record.loaiNganhAntt : [UNCLASSIFIED]
}
