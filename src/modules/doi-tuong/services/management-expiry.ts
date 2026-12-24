// Shared by client and server: no server-only imports here.
import {
  hasLoai,
  toDienQuanLyList,
  type DienQuanLyValue,
  type DoiTuong,
} from "./types/doi-tuong-types"

export const MANAGEMENT_TIME_ZONE = "Asia/Ho_Chi_Minh"

/** The first alert starts this many days before "Đến ngày". */
export const EXPIRY_WARNING_DAYS = 10

/** "sap_het": first alert; "den_han": due on or after "Đến ngày". */
export type ExpiryStage = "sap_het" | "den_han"

/** Today as yyyy-mm-dd in Vietnam, whatever the clock zone of the machine. */
export function todayInVietnam(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: MANAGEMENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

/** Whole days from `from` to `to` (yyyy-mm-dd); negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const day = (value: string) => {
    const [y, m, d] = value.split("-").map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((day(to) - day(from)) / 86_400_000)
}

/**
 * Whether a "Ma túy" subject matches the filter-only option "Diện TA,TS, đã từng
 * QL": no category is currently active. No category at all, or every end date
 * before today, matches; no end date, or ending today, counts as active.
 */
export function hasNoActiveManagement(
  record: Parameters<typeof toDienQuanLyList>[0] & {
    loai?: readonly string[] | string | null
  },
  today: string
): boolean {
  if (!hasLoai(record, "ma_tuy")) return false
  return toDienQuanLyList(record).every(
    (entry) => Boolean(entry.denNgay) && entry.denNgay! < today
  )
}

/** The two groups that have a period with "Đến ngày". */
export type ExpiryGroup = "ma_tuy" | "thi_hanh_an"

type PeriodFields = Pick<
  DoiTuong,
  "loai" | "dienQuanLy" | "thadToiDanh" | "thadDenNgay"
>

function stageOf(denNgay: string, today: string) {
  const daysLeft = daysBetween(today, denNgay)
  if (daysLeft > EXPIRY_WARNING_DAYS) return null
  return { stage: (daysLeft <= 0 ? "den_han" : "sap_het") as ExpiryStage, daysLeft }
}

/** The "Ma túy" categories of a record that have an end date. */
export function managementPeriods(record: Partial<PeriodFields>) {
  if (!record.loai || !hasLoai({ loai: record.loai }, "ma_tuy")) return []
  return toDienQuanLyList(record).filter((entry) => Boolean(entry.denNgay))
}

/** Expiry state of one "Ma túy" category entry (see getExpiry). */
export function getEntryExpiry(
  entry: { denNgay?: string | null },
  today: string
): { stage: ExpiryStage; daysLeft: number } | null {
  return entry.denNgay ? stageOf(entry.denNgay, today) : null
}

/**
 * The expiry state of the community sentence of a record, or null when there
 * is nothing to warn about (type not chosen, no "Đến ngày", or more than 10
 * days left). "Ma túy" is per category: use managementPeriods and
 * getEntryExpiry. `daysLeft` is negative once "Đến ngày" has passed.
 */
export function getExpiry(
  record: Partial<PeriodFields>,
  today: string
): { stage: ExpiryStage; daysLeft: number } | null {
  if (!record.loai) return null
  if (!hasLoai({ loai: record.loai }, "thi_hanh_an_cong_dong")) return null
  if (!record.thadDenNgay) return null
  return stageOf(record.thadDenNgay, today)
}

/** One line of the notification list. */
export type ExpiryAlert = {
  /** Unique per record, group, end date and stage: the second alert is a new one. */
  key: string
  recordId: string
  hoTen: string
  khuPho: DoiTuong["khuPho"]
  group: ExpiryGroup
  /** Management category ("Ma túy" only). */
  dienQuanLy?: DienQuanLyValue
  /** Offence ("Thi hành án cộng đồng" only). */
  toiDanh?: string
  denNgay: string
  stage: ExpiryStage
  daysLeft: number
}

export function buildExpiryAlerts(
  records: readonly DoiTuong[],
  today: string
): ExpiryAlert[] {
  const alerts: ExpiryAlert[] = []
  for (const record of records) {
    // One alert per management category that is about to end.
    for (const entry of managementPeriods(record)) {
      const drugs = getEntryExpiry(entry, today)
      if (!drugs) continue
      alerts.push({
        key: `${record.id}:${entry.dienQuanLy}:${entry.denNgay}:${drugs.stage}`,
        recordId: record.id,
        hoTen: record.hoTen,
        khuPho: record.khuPho,
        group: "ma_tuy",
        dienQuanLy: entry.dienQuanLy,
        denNgay: entry.denNgay!,
        stage: drugs.stage,
        daysLeft: drugs.daysLeft,
      })
    }
    const sentence = getExpiry(record, today)
    if (sentence) {
      alerts.push({
        key: `${record.id}:thad:${record.thadDenNgay}:${sentence.stage}`,
        recordId: record.id,
        hoTen: record.hoTen,
        khuPho: record.khuPho,
        group: "thi_hanh_an",
        toiDanh: record.thadToiDanh ?? undefined,
        denNgay: record.thadDenNgay!,
        stage: sentence.stage,
        daysLeft: sentence.daysLeft,
      })
    }
  }
  // Due ones first, then the closest deadline.
  return alerts.sort(
    (a, b) =>
      Number(b.stage === "den_han") - Number(a.stage === "den_han") ||
      a.daysLeft - b.daysLeft
  )
}
