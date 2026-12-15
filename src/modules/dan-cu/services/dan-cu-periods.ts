// Pure helpers, shared by the table (client) and the statistics (server).
import { KHU_PHO } from "@/config/khu-pho"

import type { DanCu } from "./types/dan-cu-types"

/** Value of the period filter that keeps only the newest record. */
export const LATEST_PERIOD = "moi-nhat"

/** Sortable number for a period: 12/2026 -> 202612. */
export const periodKey = (record: Pick<DanCu, "thang" | "nam">) =>
  record.nam * 100 + record.thang

export const periodLabel = (record: Pick<DanCu, "thang" | "nam">) =>
  `${record.thang}/${record.nam}`

/** The record of the newest period, if there is any. */
export function latestRecord(records: DanCu[]): DanCu | undefined {
  return records.reduce<DanCu | undefined>(
    (latest, record) =>
      !latest || periodKey(record) > periodKey(latest) ? record : latest,
    undefined
  )
}

/** The newest record of each neighborhood that has figures. */
export function latestPerKhuPho(records: DanCu[]): DanCu[] {
  return KHU_PHO.flatMap(({ value }) => {
    const latest = latestRecord(records.filter((r) => r.khuPho === value))
    return latest ? [latest] : []
  })
}
