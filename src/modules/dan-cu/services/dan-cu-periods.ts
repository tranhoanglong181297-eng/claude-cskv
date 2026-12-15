// Pure helpers, shared by the table (client) and the statistics (server).
import { KHU_PHO } from "@/config/khu-pho"
import { formatDate } from "@/lib/format"

import type { DanCu, DanCuInput } from "./types/dan-cu-types"

/** Value of the date filter that keeps only the newest record. */
export const LATEST_PERIOD = "moi-nhat"

/** Today in Vietnam as yyyy-MM-dd. */
export const todayInVietnam = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)

export const dateLabel = (record: Pick<DanCu, "ngayCapNhat">) =>
  formatDate(record.ngayCapNhat)

/** An empty part counts as 0; null when both parts are empty. */
const sumOf = (first: number | null, second: number | null) =>
  first === null && second === null ? null : (first ?? 0) + (second ?? 0)

export const tongNhanKhau = (r: Pick<DanCuInput, "soThuongTru" | "soTamTru">) =>
  sumOf(r.soThuongTru, r.soTamTru)

export const tongHo = (r: Pick<DanCuInput, "hoThuongTru" | "hoTamTru">) =>
  sumOf(r.hoThuongTru, r.hoTamTru)

/** The record with the newest date, if there is any. */
export function latestRecord(records: DanCu[]): DanCu | undefined {
  return records.reduce<DanCu | undefined>(
    (latest, record) =>
      !latest || record.ngayCapNhat > latest.ngayCapNhat ? record : latest,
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
