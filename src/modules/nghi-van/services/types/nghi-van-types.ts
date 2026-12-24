import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { HINH_ANH_MAX_COUNT, imageValueSchema } from "@/lib/image-input"
import { nullAsMissing } from "@/lib/nullable-input"

export const LOAI_NGHI_VAN = [
  { value: "nguoi", label: "Người" },
  { value: "tu_diem", label: "Tụ điểm" },
] as const

export type LoaiNghiVan = (typeof LOAI_NGHI_VAN)[number]["value"]

export const TEN_LIEN_QUAN_MAX = 100

/**
 * One related person: either a link to a "Đối tượng" record (`doiTuongId`;
 * `ten` is filled in by the server) or a typed name of someone not in that list.
 */
const lienQuanSchema = z.object({
  doiTuongId: z.string().default(""),
  ten: z
    .string()
    .trim()
    .max(TEN_LIEN_QUAN_MAX, `Tên tối đa ${TEN_LIEN_QUAN_MAX} ký tự`)
    // ";" separates the names in the Excel file.
    .refine((v) => !v.includes(";"), "Tên không được chứa dấu chấm phẩy (;)")
    .default(""),
})

/** One photo: a saved id or a new PNG/JPG data URL, with an optional note. */
const hinhAnhSchema = z.object({
  anh: imageValueSchema.min(1, "Hình ảnh không hợp lệ"),
  ghiChu: z
    .string()
    .trim()
    .max(300, "Ghi chú ảnh tối đa 300 ký tự")
    .default(""),
})

const text = (label: string, max: number) =>
  z
    .string({ error: `Vui lòng nhập ${label.toLocaleLowerCase("vi")}` })
    .trim()
    .min(1, `Vui lòng nhập ${label.toLocaleLowerCase("vi")}`)
    .max(max, `${label} tối đa ${max} ký tự`)

const optionalText = (label: string, max: number) =>
  nullAsMissing(
    z.string().trim().max(max, `${label} tối đa ${max} ký tự`).optional()
  )

/**
 * Fields a user can write. Validated on the client and on the server. No
 * defaults on the top level: a partial update must not clear other fields.
 */
export const nghiVanInputSchema = z.object({
  loai: z.enum(["nguoi", "tu_diem"], { error: "Vui lòng chọn loại" }),
  ten: text("Tên người / Tụ điểm", 200),
  thongTin: text("Thông tin nghi vấn", 5000),
  lienQuan: nullAsMissing(
    z
      .array(lienQuanSchema)
      .max(50, "Tối đa 50 đối tượng liên quan")
      // A link or a name: empty entries are dropped.
      .transform((items) => items.filter((i) => i.doiTuongId || i.ten))
      .optional()
  ),
  diaChi: optionalText("Địa chỉ", 300),
  khuPho: khuPhoSchema,
  ghiChu: optionalText("Ghi chú", 2000),
  hinhAnh: nullAsMissing(
    z
      .array(hinhAnhSchema)
      .max(HINH_ANH_MAX_COUNT, `Tối đa ${HINH_ANH_MAX_COUNT} hình ảnh`)
      .optional()
  ),
})

export const nghiVanUpdateSchema = nghiVanInputSchema.partial()

export type NghiVanInput = z.infer<typeof nghiVanInputSchema>
export type LienQuan = z.infer<typeof lienQuanSchema> & {
  /** Set on read when the linked record no longer exists; never saved. */
  daXoa?: string
}
export type HinhAnhNghiVan = z.infer<typeof hinhAnhSchema>

export type NghiVan = Omit<NghiVanInput, "lienQuan" | "hinhAnh"> & {
  id: string
  lienQuan?: LienQuan[]
  /** Empty for users who may not see photos; use `soHinhAnh` for the count. */
  hinhAnh?: HinhAnhNghiVan[]
  soHinhAnh?: number
  /** Accounts (email) set by the server. */
  nguoiTao?: string
  nguoiCapNhat?: string
  createdAt?: string
  updatedAt?: string
  createdBy?: string
  updatedBy?: string
  isDeleted?: boolean
}
