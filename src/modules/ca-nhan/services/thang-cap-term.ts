// Pure rank and term rules, shared by the page (client) and Excel (server).
// Dates are yyyy-MM-dd texts and are computed in UTC, so the result never
// depends on the time zone of the device.
import {
  capBacTheoDien,
  NIEN_HAN_NGHIEP_VU,
  SAP_DEN_HAN_THANG,
  type CapBacHam,
  type DienCapBac,
} from "@/config/cap-bac-ham"

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Same day `months` later. A day the target month does not have becomes its
 * last day: 29/02/2024 + 1 year = 28/02/2025.
 */
export function addMonthsIso(iso: string, months: number): string {
  const [year, month, day] = iso.split("-").map(Number)
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate()
  return new Date(
    Date.UTC(year, month - 1 + months, Math.min(day, lastDay))
  )
    .toISOString()
    .slice(0, 10)
}

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)

/** The rank after `capBac` within the "Diện"; undefined for the highest. */
export function capBacKeTiep(
  dien: DienCapBac,
  capBac: CapBacHam
): CapBacHam | undefined {
  const ranks = capBacTheoDien(dien)
  const index = ranks.findIndex((item) => item.value === capBac)
  return index < 0 ? undefined : ranks[index + 1]?.value
}

export type RankTerm = {
  dien: DienCapBac
  capBacMoi: CapBacHam
  ngayHuong: string
  /** Date typed by the user; wins over the computed one. */
  ngayDenHanTuNhap?: string | null
}

/** Date set by the term rules; null when they do not give one. */
export function ngayDenHanTheoQuyDinh(
  record: Pick<RankTerm, "dien" | "capBacMoi" | "ngayHuong">
): string | null {
  if (record.dien !== "nghiep_vu") return null
  const term = NIEN_HAN_NGHIEP_VU[record.capBacMoi]
  return term ? addMonthsIso(record.ngayHuong, term.nam * 12) : null
}

export const ngayDenHan = (record: RankTerm) =>
  record.ngayDenHanTuNhap || ngayDenHanTheoQuyDinh(record)

export type TrangThaiHan = "chua_den_han" | "sap_den_han" | "da_du_thoi_han"

export const TRANG_THAI_HAN: Record<TrangThaiHan, string> = {
  chua_den_han: "Chưa đến hạn",
  sap_den_han: "Sắp đến hạn",
  da_du_thoi_han: "Đã đủ thời hạn",
}

export function trangThaiHan(denHan: string, today: string): TrangThaiHan {
  if (denHan <= today) return "da_du_thoi_han"
  return denHan <= addMonthsIso(today, SAP_DEN_HAN_THANG)
    ? "sap_den_han"
    : "chua_den_han"
}

type Decision = {
  ngayHuong: string
  ngayQuyetDinh: string
  createdAt?: string
}

/** Newest first; decisions with the same effective date by decision date. */
const newestFirst = (a: Decision, b: Decision) =>
  b.ngayHuong.localeCompare(a.ngayHuong) ||
  b.ngayQuyetDinh.localeCompare(a.ngayQuyetDinh) ||
  (b.createdAt ?? "").localeCompare(a.createdAt ?? "")

/** The decision in force today, and the next one not yet in force. */
export function capBacHienTai<T extends Decision>(records: T[], today: string) {
  const sorted = [...records].sort(newestFirst)
  return {
    hienTai: sorted.find((record) => record.ngayHuong <= today),
    sapHuong: sorted.filter((record) => record.ngayHuong > today).pop(),
  }
}
