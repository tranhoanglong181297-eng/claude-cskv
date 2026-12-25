// Pure year-over-year comparison, shared by the table and the Excel export.
import type { KeKhai, TaiSan } from "./types/tai-san-types"

export const tongTaiSan = (record: Pick<KeKhai, "taiSan">) =>
  (record.taiSan ?? []).reduce((sum, item) => sum + (item.giaTri ?? 0), 0)

/** The newest declaration before `nam` (normally the year before). */
export function previousDeclaration<T extends { nam: number }>(
  records: T[],
  nam: number
): T | undefined {
  return records
    .filter((record) => record.nam < nam)
    .reduce<T | undefined>(
      (latest, record) => (!latest || record.nam > latest.nam ? record : latest),
      undefined
    )
}

export type GroupComparison = {
  nhom: string
  soTruoc: number
  soNay: number
  truoc: number
  nay: number
}

/** Count and value per asset group, for groups used in either year. */
export function compareGroups(
  before: TaiSan[],
  after: TaiSan[],
  order: string[]
): GroupComparison[] {
  const used = [...before, ...after].map((item) => item.nhom)
  const of = (items: TaiSan[], nhom: string) =>
    items.filter((item) => item.nhom === nhom)
  return [...new Set([...order, ...used])]
    .filter((nhom) => used.includes(nhom))
    .map((nhom) => ({
      nhom,
      soTruoc: of(before, nhom).length,
      soNay: of(after, nhom).length,
      truoc: tongTaiSan({ taiSan: of(before, nhom) }),
      nay: tongTaiSan({ taiSan: of(after, nhom) }),
    }))
}
