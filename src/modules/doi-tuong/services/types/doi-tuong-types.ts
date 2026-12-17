import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { locationShape } from "@/lib/coordinates"
import { nullAsMissing } from "@/lib/nullable-input"
import { hinhAnhSchema } from "@/lib/image-input"

export const LOAI_DOI_TUONG = [
  { value: "ma_tuy", label: "Ma túy" },
  { value: "hinh_su", label: "Hình sự" },
  { value: "kinh_te", label: "Kinh tế" },
  { value: "thi_hanh_an_cong_dong", label: "Thi hành án cộng đồng" },
] as const

/** `className` colors the status badge in both light and dark mode. */
export const TINH_TRANG_DOI_TUONG = [
  {
    value: "nguy_co_cao",
    label: "Nguy cơ cao",
    className:
      "border-red-300 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
  },
  {
    value: "can_theo_doi",
    label: "Cần theo dõi",
    className:
      "border-yellow-400 bg-yellow-100 text-yellow-900 dark:border-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
  },
  {
    value: "nguy_co_thap",
    label: "Nguy cơ thấp",
    className:
      "border-green-300 bg-green-100 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-300",
  },
] as const

export const GIOI_TINH = [
  { value: "nam", label: "Nam" },
  { value: "nu", label: "Nữ" },
  { value: "khac", label: "Khác" },
] as const

export type LoaiDoiTuong = (typeof LOAI_DOI_TUONG)[number]["value"]
export type TinhTrangDoiTuong = (typeof TINH_TRANG_DOI_TUONG)[number]["value"]

const TINH_TRANG_VALUES = TINH_TRANG_DOI_TUONG.map((option) => option.value)
const TEN_GOI_KHAC_ERROR = "Vui lòng nhập tên gọi khác"

const NOI_O_HIEN_TAI_ERROR = "Vui lòng nhập nơi ở hiện tại"

const CURRENT_YEAR =new Date().getFullYear()

const tienAnTienSuSchema = z
  .array(
    z.object({
      hanhVi: z.string().trim().default(""),
      coQuanXuLy: z.string().trim().default(""),
      hinhThucXuLy: z.string().trim().default(""),
    })
  )
  // Entries with nothing filled in are dropped.
  .transform((items) =>
    items.filter((item) => Object.values(item).some(Boolean))
  )

/** Fields a user can write. Validated on the client and on the server. */
export const doiTuongInputSchema = z.object({
  khuPho: khuPhoSchema,
  hoTen: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  tenGoiKhac: z
    .string({ error: TEN_GOI_KHAC_ERROR })
    .trim()
    .min(1, TEN_GOI_KHAC_ERROR),
  namSinh: z
    .number({ error: "Vui lòng nhập năm sinh" })
    .int("Năm sinh không hợp lệ")
    .min(1900, "Năm sinh không hợp lệ")
    .max(CURRENT_YEAR, "Năm sinh không hợp lệ"),
  gioiTinh: z.enum(["nam", "nu", "khac"], {
    error: "Vui lòng chọn giới tính",
  }),
  soCccd: z
    .string()
    .trim()
    .regex(/^(\d{12})?$/, "Số CCCD phải gồm đúng 12 chữ số")
    .transform((v) => v || null)
    .nullable()
    .optional(),
  noiThuongTru: nullAsMissing(z.string().trim().optional()),
  noiOHienTai: z
    .string({ error: NOI_O_HIEN_TAI_ERROR })
    .trim()
    .min(1, NOI_O_HIEN_TAI_ERROR),
  loai: z.enum(["ma_tuy", "hinh_su", "kinh_te", "thi_hanh_an_cong_dong"], {
    error: "Vui lòng chọn loại đối tượng",
  }),
  tinhTrang: z.enum(TINH_TRANG_VALUES, {
    error: "Vui lòng chọn tình trạng",
  }),
  // Current residence on the map (sensitive, admins only). Both set or both null.
  ...locationShape,
  tienAnTienSu: nullAsMissing(tienAnTienSuSchema.optional()),
  hinhAnh: hinhAnhSchema,
  ghiChu: nullAsMissing(
    z.string().trim().max(1000, "Ghi chú tối đa 1000 ký tự").optional()
  ),
})

export const doiTuongUpdateSchema = doiTuongInputSchema.partial()

export const doiTuongSchema = doiTuongInputSchema.extend({
  id: z.string(),
  // Records created before this field existed have no alias.
  tenGoiKhac: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type DoiTuongInput = z.infer<typeof doiTuongInputSchema>
export type DoiTuong = z.infer<typeof doiTuongSchema>
