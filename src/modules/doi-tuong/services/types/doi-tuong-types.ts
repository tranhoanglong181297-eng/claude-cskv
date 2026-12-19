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

/** Management category, only when the types include "Ma túy". */
export const DIEN_QUAN_LY = [
  { value: "quan_ly_nguoi_su_dung", label: "Quản lý người sử dụng" },
  { value: "sau_cai", label: "Sau cai" },
  { value: "methadone", label: "Methadone" },
] as const

export type LoaiDoiTuong = (typeof LOAI_DOI_TUONG)[number]["value"]
export type TinhTrangDoiTuong = (typeof TINH_TRANG_DOI_TUONG)[number]["value"]

const LOAI_VALUES = LOAI_DOI_TUONG.map((option) => option.value)
const LOAI_ERROR = "Vui lòng chọn ít nhất một loại đối tượng"

/** Legacy records store one value ("ma_tuy"); it becomes ["ma_tuy"]. */
export function toLoaiList(value: unknown): unknown {
  if (typeof value === "string") return value ? [value] : []
  return value
}

/** True when the subject has the given type among its types. */
export function hasLoai(
  record: { loai?: readonly string[] | string | null },
  type: string
): boolean {
  const list = toLoaiList(record.loai)
  return Array.isArray(list) && list.includes(type)
}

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

/** Empty text is stored as null, so that clearing the field is saved. */
const emptyAsNull = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    schema.nullable().optional()
  )

const doiTuongBaseSchema = z.object({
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
  // One subject can have several types at once. A single legacy value is
  // read as a list of one.
  loai: z.preprocess(
    toLoaiList,
    z.array(z.enum(LOAI_VALUES), { error: LOAI_ERROR }).min(1, LOAI_ERROR)
  ),
  tinhTrang: z.enum(TINH_TRANG_VALUES, {
    error: "Vui lòng chọn tình trạng",
  }),
  // Current residence on the map (sensitive, admins only). Both set or both null.
  ...locationShape,
  // Management category: only when loai includes "ma_tuy"; all optional and nullable.
  dienQuanLy: emptyAsNull(
    z.enum(["quan_ly_nguoi_su_dung", "sau_cai", "methadone"], {
      error: "Diện quản lý không hợp lệ",
    })
  ),
  dienQuanLyTuNgay: emptyAsNull(z.iso.date({ error: "Từ ngày không hợp lệ" })),
  dienQuanLyDenNgay: emptyAsNull(
    z.iso.date({ error: "Đến ngày không hợp lệ" })
  ),
  soQuyetDinh: emptyAsNull(
    z.string().trim().max(100, "Số quyết định tối đa 100 ký tự")
  ),
  tienAnTienSu: nullAsMissing(tienAnTienSuSchema.optional()),
  hinhAnh: hinhAnhSchema,
  ghiChu: nullAsMissing(
    z.string().trim().max(1000, "Ghi chú tối đa 1000 ký tự").optional()
  ),
})

type ManagementFields = {
  dienQuanLy?: string | null
  dienQuanLyTuNgay?: string | null
  dienQuanLyDenNgay?: string | null
}

/** Period rules of "Diện quản lý". `fullRecord` is false for partial updates. */
function checkDienQuanLy(fullRecord: boolean) {
  return (value: ManagementFields, ctx: z.RefinementCtx) => {
    const { dienQuanLy, dienQuanLyTuNgay: tu, dienQuanLyDenNgay: den } = value
    if (dienQuanLy && !tu && (fullRecord || tu !== undefined)) {
      ctx.addIssue({
        code: "custom",
        path: ["dienQuanLyTuNgay"],
        message: "Vui lòng nhập từ ngày",
      })
    }
    if (tu && den && den < tu) {
      ctx.addIssue({
        code: "custom",
        path: ["dienQuanLyDenNgay"],
        message: "Đến ngày không được trước từ ngày",
      })
    }
  }
}

/** Fields a user can write. Validated on the client and on the server. */
export const doiTuongInputSchema = doiTuongBaseSchema.superRefine(
  checkDienQuanLy(true)
)

export const doiTuongUpdateSchema = doiTuongBaseSchema
  .partial()
  .superRefine(checkDienQuanLy(false))

export const doiTuongSchema = doiTuongBaseSchema.extend({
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
