/**
 * Choices of "Xếp loại hàng năm". Extend the lists here only; `value` is
 * stored in the records, so never change it once in use.
 */

export const DANH_HIEU_THI_DUA = [
  { value: "chien_si_thi_dua_co_so", label: "Chiến sĩ thi đua cơ sở" },
  { value: "chien_si_tien_tien", label: "Chiến sĩ tiên tiến" },
  { value: "khong", label: "Không" },
] as const

export type DanhHieuThiDua = (typeof DANH_HIEU_THI_DUA)[number]["value"]

export const XEP_LOAI_CONG_VIEC = [
  { value: "hoan_thanh_xuat_sac", label: "Hoàn thành xuất sắc nhiệm vụ" },
  { value: "hoan_thanh_tot", label: "Hoàn thành tốt nhiệm vụ" },
  { value: "hoan_thanh", label: "Hoàn thành nhiệm vụ" },
] as const

export type XepLoaiCongViec = (typeof XEP_LOAI_CONG_VIEC)[number]["value"]

/**
 * Without a title there is no decision to record. Also called with unfinished
 * form values, hence `unknown`.
 */
export const coQuyetDinhDanhHieu = (danhHieu: unknown) => danhHieu !== "khong"
