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

/** The two groups that have a period with "Đến ngày". */
export type ExpiryGroup = "ma_tuy" | "thi_hanh_an"

type PeriodFields = Pick<
  DoiTuong,
  | "loai"
  | "dienQuanLy"
  | "dienQuanLyDenNgay"
  | "thadToiDanh"
  | "thadDenNgay"
>

function stageOf(denNgay: string, today: string) {
  const daysLeft = daysBetween(today, denNgay)
  if (daysLeft > EXPIRY_WARNING_DAYS) return null
  return { stage: (daysLeft <= 0 ? "den_han" : "sap_het") as ExpiryStage, daysLeft }
}

/**
 * The expiry state of the active period of one group, or null when there is
 * nothing to warn about (type not chosen, no "Đến ngày", or more than 10 days
 * left). "Ma túy" also needs a management category.
 * `daysLeft` is negative once "Đến ngày" has passed.
 */
export function getExpiry(
  record: Partial<PeriodFields>,
  today: string,
  group: ExpiryGroup = "ma_tuy"
): { stage: ExpiryStage; daysLeft: number } | null {
  if (!record.loai) return null
  if (group === "ma_tuy") {
    if (!hasLoai({ loai: record.loai }, "ma_tuy")) return null
    if (!record.dienQuanLy || !record.dienQuanLyDenNgay) return null
    return stageOf(record.dienQuanLyDenNgay, today)
  }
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
  dienQuanLy?: NonNullable<DoiTuong["dienQuanLy"]>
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
    const drugs = getExpiry(record, today, "ma_tuy")
    if (drugs) {
      alerts.push({
        key: `${record.id}:${record.dienQuanLyDenNgay}:${drugs.stage}`,
        recordId: record.id,
        hoTen: record.hoTen,
        khuPho: record.khuPho,
        group: "ma_tuy",
        dienQuanLy: record.dienQuanLy!,
        denNgay: record.dienQuanLyDenNgay!,
        stage: drugs.stage,
        daysLeft: drugs.daysLeft,
      })
    }
    const sentence = getExpiry(record, today, "thi_hanh_an")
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
