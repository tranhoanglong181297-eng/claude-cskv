/**
 * Police ranks, who may hold them, and the promotion terms.
 * Change the terms here only.
 */

/** Every rank, lowest first: the order is used to compare two ranks. */
export const CAP_BAC_HAM = [
  { value: "binh_nhi", label: "Binh nhì" },
  { value: "binh_nhat", label: "Binh nhất" },
  { value: "ha_si", label: "Hạ sĩ" },
  { value: "trung_si", label: "Trung sĩ" },
  { value: "thuong_si", label: "Thượng sĩ" },
  { value: "thieu_uy", label: "Thiếu úy" },
  { value: "trung_uy", label: "Trung úy" },
  { value: "thuong_uy", label: "Thượng úy" },
  { value: "dai_uy", label: "Đại úy" },
  { value: "thieu_ta", label: "Thiếu tá" },
  { value: "trung_ta", label: "Trung tá" },
  { value: "thuong_ta", label: "Thượng tá" },
  { value: "dai_ta", label: "Đại tá" },
  { value: "thieu_tuong", label: "Thiếu tướng" },
  { value: "trung_tuong", label: "Trung tướng" },
  { value: "thuong_tuong", label: "Thượng tướng" },
  { value: "dai_tuong", label: "Đại tướng" },
] as const

export type CapBacHam = (typeof CAP_BAC_HAM)[number]["value"]

export const DIEN_CAP_BAC = [
  { value: "nghiep_vu", label: "Sĩ quan, hạ sĩ quan nghiệp vụ" },
  {
    value: "chuyen_mon_ky_thuat",
    label: "Sĩ quan, hạ sĩ quan chuyên môn kỹ thuật",
  },
  { value: "nghia_vu", label: "Hạ sĩ quan, chiến sĩ nghĩa vụ" },
] as const

export type DienCapBac = (typeof DIEN_CAP_BAC)[number]["value"]

/** Lowest and highest rank of each "Diện". */
const GIOI_HAN: Record<DienCapBac, [CapBacHam, CapBacHam]> = {
  nghiep_vu: ["ha_si", "dai_tuong"],
  chuyen_mon_ky_thuat: ["ha_si", "thuong_ta"],
  nghia_vu: ["binh_nhi", "thuong_si"],
}

export const thuTuCapBac = (capBac: CapBacHam) =>
  CAP_BAC_HAM.findIndex((item) => item.value === capBac)

/** The ranks of a "Diện", lowest first. */
export function capBacTheoDien(dien: DienCapBac) {
  const [from, to] = GIOI_HAN[dien]
  return CAP_BAC_HAM.slice(thuTuCapBac(from), thuTuCapBac(to) + 1)
}

export type NienHan = {
  /** Years to serve in the rank before the next one. */
  nam: number
  /** The law only sets a minimum. */
  toiThieu?: boolean
}

/**
 * Years from each rank to the next one, for "nghiệp vụ" only. The other two
 * have no fixed term: the user enters the date.
 */
export const NIEN_HAN_NGHIEP_VU: Partial<Record<CapBacHam, NienHan>> = {
  ha_si: { nam: 1 },
  trung_si: { nam: 1 },
  thuong_si: { nam: 2 },
  thieu_uy: { nam: 2 },
  trung_uy: { nam: 3 },
  thuong_uy: { nam: 3 },
  dai_uy: { nam: 4 },
  thieu_ta: { nam: 4 },
  trung_ta: { nam: 4 },
  thuong_ta: { nam: 4 },
  dai_ta: { nam: 4, toiThieu: true },
  thieu_tuong: { nam: 4, toiThieu: true },
  trung_tuong: { nam: 4, toiThieu: true },
  thuong_tuong: { nam: 4, toiThieu: true },
}

/** "Sắp đến hạn" starts this many months before the date. */
export const SAP_DEN_HAN_THANG = 6
