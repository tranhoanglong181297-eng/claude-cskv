import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { locationShape } from "@/lib/coordinates"
import { nullAsMissing } from "@/lib/nullable-input"
import { hinhAnhSchema } from "@/lib/image-input"

/** Business type: every business has exactly one. */
export const LOAI_HINH_CO_SO = [
  { value: "co_dkantt", label: "CSKD có ĐKANTT" },
  { value: "nha_tro", label: "Nhà trọ" },
  { value: "nha_nguyen_can", label: "Nhà thuê nguyên căn" },
  { value: "khac", label: "CSKD khác" },
] as const

/** Industries of a CSKD có ĐKANTT; one establishment may have several. */
export const LOAI_NGANH_ANTT = [
  { value: "luu_tru", label: "Cơ sở lưu trú" },
  { value: "massage", label: "Massage" },
  { value: "karaoke", label: "Karaoke" },
  { value: "in_an", label: "In ấn" },
  { value: "dich_vu_bao_ve", label: "Dịch vụ bảo vệ" },
  { value: "cam_do", label: "Cầm đồ" },
] as const

/** Managing agency of the establishment. The value is also the label. */
export const CO_QUAN_QUAN_LY = [
  { value: "CAP", label: "CAP" },
  { value: "PC06", label: "PC06" },
] as const

/** Old single-select values that still exist; the others cannot be mapped. */
export const LEGACY_LOAI_NGANH_ANTT: Record<string, LoaiNganhAntt> = {
  cam_do: "cam_do",
  karaoke_vu_truong: "karaoke",
  luu_tru: "luu_tru",
  massage: "massage",
}

/** Business form of a CSKD có ĐKANTT ("Loại hình" in the form). */
export const LOAI_HINH_KINH_DOANH = [
  { value: "ho_kinh_doanh", label: "Hộ kinh doanh" },
  { value: "doanh_nghiep", label: "Doanh nghiệp" },
] as const

export const TRANG_THAI_CO_SO = [
  { value: "dang_hoat_dong", label: "Đang hoạt động" },
  { value: "tam_ngung", label: "Tạm ngưng" },
  { value: "da_nghi", label: "Đã nghỉ" },
] as const

/** Status of the security & order certificate (CSKD có ĐKANTT only). */
export const TINH_TRANG_GIAY_ANTT = [
  { value: "da_cap", label: "Đã cấp" },
  { value: "chua_cap", label: "Chưa cấp" },
] as const

export type TinhTrangGiayAntt = (typeof TINH_TRANG_GIAY_ANTT)[number]["value"]

/** True when the establishment needs the certificate but does not have it. */
export function isChuaCapGiayAntt(record: {
  loaiHinh?: string
  coDieuKienAntt?: boolean
  tinhTrangGiayAntt?: string | null
}): boolean {
  const needsCertificate =
    record.loaiHinh === "co_dkantt" ||
    (!record.loaiHinh && record.coDieuKienAntt === true)
  return needsCertificate && record.tinhTrangGiayAntt !== "da_cap"
}

export type LoaiNganhAntt = (typeof LOAI_NGANH_ANTT)[number]["value"]
export type CoQuanQuanLy = (typeof CO_QUAN_QUAN_LY)[number]["value"]

const loaiNganhAnttSchema = z.enum(
  LOAI_NGANH_ANTT.map((o) => o.value) as [LoaiNganhAntt, ...LoaiNganhAntt[]],
  { error: "Loại ngành nghề không hợp lệ" }
)

const coSoBaseSchema = z.object({
  khuPho: khuPhoSchema,
  tenCoSo: z.string().trim().min(2, "Tên cơ sở phải có ít nhất 2 ký tự"),
  // Optional: may be empty (or null from older clients) and is stored as "".
  chuCoSo: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ""),
  // Optional: the format is only checked when a number is entered.
  soDienThoai: nullAsMissing(z
    .string()
    .trim()
    .regex(/^([0-9+\s.-]{9,20})?$/, "Số điện thoại không hợp lệ")
    .optional()),
  namSinhChuCoSo: z
    .number({ error: "Năm sinh không hợp lệ" })
    .int("Năm sinh không hợp lệ")
    .min(1900, "Năm sinh phải từ 1900 trở đi")
    .refine((year) => year <= new Date().getFullYear(), {
      message: "Năm sinh không được lớn hơn năm hiện tại",
    })
    .nullable()
    .optional(),
  soCccdChuCoSo: nullAsMissing(z
    .string()
    .trim()
    .regex(/^(\d{12})?$/, "Số CCCD phải gồm đúng 12 chữ số")
    .optional()),
  diaChi: z.string().trim().min(1, "Vui lòng nhập địa chỉ"),
  // Optional, and only kept for loaiHinh "khac".
  nganhNghe: nullAsMissing(z.string().trim().optional()),
  loaiHinh: z.enum(["co_dkantt", "nha_tro", "nha_nguyen_can", "khac"], {
    error: "Vui lòng chọn loại hình cơ sở",
  }),
  // Only for loaiHinh "co_dkantt": the industries (several allowed) and the
  // one managing agency. "" only exists on a new form before the user picks.
  loaiNganhAntt: nullAsMissing(z.array(loaiNganhAnttSchema).optional()),
  coQuanQuanLy: z
    .enum(["CAP", "PC06", ""], { error: "Cơ quan quản lý không hợp lệ" })
    .nullable()
    .optional(),
  // Only for loaiHinh "co_dkantt"; a missing value counts as "chua_cap".
  tinhTrangGiayAntt: z
    .enum(["da_cap", "chua_cap", ""], {
      error: "Tình trạng Giấy ANTT không hợp lệ",
    })
    .nullable()
    .optional(),
  soGiayChungNhan: nullAsMissing(z.string().trim().optional()),
  ngayCap: nullAsMissing(z
    .union([z.iso.date(), z.literal("")], { error: "Ngày cấp không hợp lệ" })
    .optional()),
  // Only for loaiHinh "co_dkantt".
  soGpkd: nullAsMissing(z.string().trim().optional()),
  soNhanVien: z
    .number({ error: "Số nhân viên không hợp lệ" })
    .int("Số nhân viên phải là số nguyên")
    .min(0, "Số nhân viên không được âm")
    .nullable()
    .optional(),
  loaiHinhKinhDoanh: nullAsMissing(z
    .enum(["ho_kinh_doanh", "doanh_nghiep", ""], {
      error: "Loại hình không hợp lệ",
    })
    .optional()),
  trangThai: z.enum(["dang_hoat_dong", "tam_ngung", "da_nghi"], {
    error: "Vui lòng chọn trạng thái",
  }),
  // Both optional: records saved before they existed have neither.
  ...locationShape,
  hinhAnh: hinhAnhSchema,
})

/**
 * Create / full-record validation. coDieuKienAntt is derived from loaiHinh.
 * Conditional businesses need a business line; the others have the ANTT fields
 * cleared.
 */
export const coSoInputSchema = coSoBaseSchema
  .superRefine((value, ctx) => {
    if (value.loaiHinh === "co_dkantt") {
      if (!value.loaiNganhAntt?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["loaiNganhAntt"],
          message: "Vui lòng chọn ít nhất một loại ngành nghề",
        })
      }
      if (!value.coQuanQuanLy) {
        ctx.addIssue({
          code: "custom",
          path: ["coQuanQuanLy"],
          message: "Vui lòng chọn cơ quan quản lý",
        })
      }
    }
    if (value.loaiHinh === "co_dkantt" && !value.loaiHinhKinhDoanh) {
      ctx.addIssue({
        code: "custom",
        path: ["loaiHinhKinhDoanh"],
        message: "Vui lòng chọn loại hình",
      })
    }
  })
  .transform((value) => {
    // Optional values are saved as "" / null, never left out, so that
    // clearing them on edit takes effect. Fields of other types are cleared.
    const common = {
      ...value,
      nganhNghe: value.loaiHinh === "khac" ? (value.nganhNghe ?? "") : "",
      soDienThoai: value.soDienThoai ?? "",
      namSinhChuCoSo: value.namSinhChuCoSo ?? null,
      soCccdChuCoSo: value.soCccdChuCoSo ?? "",
    }
    return value.loaiHinh === "co_dkantt"
      ? {
          ...common,
          coDieuKienAntt: true,
          loaiNganhAntt: [...new Set(value.loaiNganhAntt ?? [])],
          coQuanQuanLy: value.coQuanQuanLy || null,
          tinhTrangGiayAntt: (value.tinhTrangGiayAntt ||
            "chua_cap") as TinhTrangGiayAntt,
          soGpkd: value.soGpkd ?? "",
          soNhanVien: value.soNhanVien ?? null,
          loaiHinhKinhDoanh: value.loaiHinhKinhDoanh ?? "",
        }
      : {
          ...common,
          coDieuKienAntt: false,
          loaiNganhAntt: [] as LoaiNganhAntt[],
          coQuanQuanLy: null,
          soGiayChungNhan: "",
          ngayCap: "",
          tinhTrangGiayAntt: "" as const,
          soGpkd: "",
          soNhanVien: null,
          loaiHinhKinhDoanh: "" as const,
        }
  })

/** PATCH body. The merged record is re-checked with coSoInputSchema. */
export const coSoUpdateSchema = coSoBaseSchema.partial()

export const coSoSchema = coSoBaseSchema.extend({
  id: z.string(),
  coDieuKienAntt: z.boolean(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type CoSoInput = z.infer<typeof coSoInputSchema>
export type CoSo = z.infer<typeof coSoSchema>

/** Drop the owner's citizen ID, for users who may not see personal data. */
export function withoutPersonalData<T extends { soCccdChuCoSo?: string }>(
  record: T
): T {
  const copy = { ...record }
  delete copy.soCccdChuCoSo
  return copy
}

/**
 * Fill loaiHinh on records saved before it existed, keep coDieuKienAntt in
 * step with it, and bring older industry shapes up to date: the single string
 * loaiNganhAntt becomes a one-item list, and the short-lived per-industry
 * nganhNgheAntt list ([{ loaiNganhNghe, coQuanQuanLy }]) becomes the list plus
 * one agency (when its entries agree).
 */
export function withLoaiHinh(record: CoSo): CoSo {
  const loaiHinh =
    record.loaiHinh || (record.coDieuKienAntt ? "co_dkantt" : "khac")
  const { nganhNgheAntt: pairs, ...rest } = record as CoSo & {
    nganhNgheAntt?: { loaiNganhNghe: LoaiNganhAntt; coQuanQuanLy?: string }[]
  }
  const stored: unknown = record.loaiNganhAntt
  let industries: LoaiNganhAntt[] = []
  let agency = record.coQuanQuanLy ?? null
  if (Array.isArray(stored)) {
    industries = stored
  } else if (typeof stored === "string" && LEGACY_LOAI_NGANH_ANTT[stored]) {
    industries = [LEGACY_LOAI_NGANH_ANTT[stored]]
  } else if (Array.isArray(pairs)) {
    industries = pairs.map((p) => p.loaiNganhNghe)
    const agencies = new Set(pairs.map((p) => p.coQuanQuanLy).filter(Boolean))
    if (!agency && agencies.size === 1) {
      agency = [...agencies][0] as CoQuanQuanLy
    }
  }
  return {
    ...rest,
    loaiHinh,
    coDieuKienAntt: loaiHinh === "co_dkantt",
    loaiNganhAntt: industries,
    coQuanQuanLy: agency,
    tinhTrangGiayAntt:
      loaiHinh === "co_dkantt"
        ? record.tinhTrangGiayAntt === "da_cap"
          ? "da_cap"
          : "chua_cap"
        : (record.tinhTrangGiayAntt ?? ""),
  }
}
