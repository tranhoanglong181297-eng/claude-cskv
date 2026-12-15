import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { locationShape } from "@/lib/coordinates"
import { hinhAnhSchema } from "@/lib/image-input"

/** Business type: every business has exactly one. */
export const LOAI_HINH_CO_SO = [
  { value: "co_dkantt", label: "CSKD có ĐKANTT" },
  { value: "nha_tro", label: "Nhà trọ" },
  { value: "nha_nguyen_can", label: "Nhà thuê nguyên căn" },
  { value: "khac", label: "CSKD khác" },
] as const

export const LOAI_NGANH_ANTT = [
  { value: "cam_do", label: "Cầm đồ" },
  { value: "karaoke_vu_truong", label: "Karaoke / Vũ trường" },
  { value: "luu_tru", label: "Cơ sở lưu trú" },
  { value: "massage", label: "Massage" },
  { value: "khi_xang_dau", label: "Kinh doanh khí / xăng dầu" },
  { value: "khac", label: "Ngành nghề khác" },
] as const

export const TRANG_THAI_CO_SO = [
  { value: "dang_hoat_dong", label: "Đang hoạt động" },
  { value: "tam_ngung", label: "Tạm ngưng" },
  { value: "da_nghi", label: "Đã nghỉ" },
] as const

/** Values of the "has security conditions" table filter. */
export const DIEU_KIEN_ANTT = [
  { value: "co", label: "Có điều kiện ANTT" },
  { value: "khong", label: "Không có điều kiện ANTT" },
] as const

export type LoaiNganhAntt = (typeof LOAI_NGANH_ANTT)[number]["value"]

const coSoBaseSchema = z.object({
  khuPho: khuPhoSchema,
  tenCoSo: z.string().trim().min(2, "Tên cơ sở phải có ít nhất 2 ký tự"),
  chuCoSo: z.string().trim().min(2, "Vui lòng nhập tên chủ cơ sở"),
  soDienThoai: z
    .string()
    .trim()
    .regex(/^[0-9+\s.-]{9,20}$/, "Số điện thoại không hợp lệ"),
  diaChi: z.string().trim().min(1, "Vui lòng nhập địa chỉ"),
  nganhNghe: z.string().trim().min(1, "Vui lòng nhập ngành nghề"),
  loaiHinh: z.enum(["co_dkantt", "nha_tro", "nha_nguyen_can", "khac"], {
    error: "Vui lòng chọn loại hình cơ sở",
  }),
  loaiNganhAntt: z
    .enum(
      [
        "cam_do",
        "karaoke_vu_truong",
        "luu_tru",
        "massage",
        "khi_xang_dau",
        "khac",
        "",
      ],
      { error: "Loại ngành nghề không hợp lệ" }
    )
    .optional(),
  soGiayChungNhan: z.string().trim().optional(),
  ngayCap: z
    .union([z.iso.date(), z.literal("")], { error: "Ngày cấp không hợp lệ" })
    .optional(),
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
    if (value.loaiHinh === "co_dkantt" && !value.loaiNganhAntt) {
      ctx.addIssue({
        code: "custom",
        path: ["loaiNganhAntt"],
        message: "Vui lòng chọn loại ngành nghề có điều kiện",
      })
    }
  })
  .transform((value) =>
    value.loaiHinh === "co_dkantt"
      ? { ...value, coDieuKienAntt: true }
      : {
          ...value,
          coDieuKienAntt: false,
          loaiNganhAntt: "" as const,
          soGiayChungNhan: "",
          ngayCap: "",
        }
  )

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

/**
 * Fill loaiHinh on records saved before it existed, and keep coDieuKienAntt in
 * step with it.
 */
export function withLoaiHinh(record: CoSo): CoSo {
  const loaiHinh =
    record.loaiHinh || (record.coDieuKienAntt ? "co_dkantt" : "khac")
  return { ...record, loaiHinh, coDieuKienAntt: loaiHinh === "co_dkantt" }
}
