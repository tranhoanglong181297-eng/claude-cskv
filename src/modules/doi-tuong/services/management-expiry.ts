// Shared by client and server: no server-only imports here.
import {
  hasLoai,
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

type ManagementFields = Pick<
  DoiTuong,
  "loai" | "dienQuanLy" | "dienQuanLyDenNgay"
>

/**
 * The expiry state of the active management of a "Ma túy" subject, or null
 * when there is nothing to warn about (not "Ma túy", no management, no
 * "Đến ngày", or more than 10 days left).
 * `daysLeft` is negative once "Đến ngày" has passed.
 */
export function getExpiry(
  record: Partial<ManagementFields>,
  today: string
): { stage: ExpiryStage; daysLeft: number } | null {
  if (!record.loai || !hasLoai({ loai: record.loai }, "ma_tuy")) return null
  if (!record.dienQuanLy || !record.dienQuanLyDenNgay) return null
  const daysLeft = daysBetween(today, record.dienQuanLyDenNgay)
  if (daysLeft > EXPIRY_WARNING_DAYS) return null
  return { stage: daysLeft <= 0 ? "den_han" : "sap_het", daysLeft }
}

/** One line of the notification list. */
export type ExpiryAlert = {
  /** Unique per record, end date and stage: the second alert is a new one. */
  key: string
  recordId: string
  hoTen: string
  khuPho: DoiTuong["khuPho"]
  dienQuanLy: NonNullable<DoiTuong["dienQuanLy"]>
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
    const expiry = getExpiry(record, today)
    if (!expiry) continue
    alerts.push({
      key: `${record.id}:${record.dienQuanLyDenNgay}:${expiry.stage}`,
      recordId: record.id,
      hoTen: record.hoTen,
      khuPho: record.khuPho,
      dienQuanLy: record.dienQuanLy!,
      denNgay: record.dienQuanLyDenNgay!,
      stage: expiry.stage,
      daysLeft: expiry.daysLeft,
    })
  }
  // Due ones first, then the closest deadline.
  return alerts.sort(
    (a, b) =>
      Number(b.stage === "den_han") - Number(a.stage === "den_han") ||
      a.daysLeft - b.daysLeft
  )
}
