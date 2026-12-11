// Pure helpers, shared by the table (client) and the statistics (server).
import type { DanCu } from "./types/dan-cu-types"

/** Value of the period filter that keeps the newest record of every tổ. */
export const LATEST_PERIOD = "moi-nhat"

/** Sortable number for a period: 12/2026 -> 202612. */
export const periodKey = (record: Pick<DanCu, "thang" | "nam">) =>
  record.nam * 100 + record.thang

export const periodLabel = (record: Pick<DanCu, "thang" | "nam">) =>
  `${record.thang}/${record.nam}`

/** The newest record of every tổ. */
export function latestPerGroup(records: DanCu[]): DanCu[] {
  const latest = new Map<number, DanCu>()
  for (const record of records) {
    const current = latest.get(record.toDanPho)
    if (!current || periodKey(record) > periodKey(current)) {
      latest.set(record.toDanPho, record)
    }
  }
  return [...latest.values()]
}
