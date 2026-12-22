import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { locationShape } from "@/lib/coordinates"
import { nullAsMissing } from "@/lib/nullable-input"
import { hinhAnhSchema } from "@/lib/image-input"
import {
  PARTIAL_DATE_REQUIRED_ERROR,
  legacyYearToText,
  parsePartialDate,
} from "@/lib/partial-date"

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

const NOI_O_HIEN_TAI_ERROR = "Vui lòng nhập nơi ở hiện tại"

/**
 * "Ngày, tháng, năm sinh": yyyy, mm/yyyy or dd/mm/yyyy, kept at the precision
 * entered. A legacy numeric year (1990) is read as the text "1990".
 */
export const ngayThangNamSinhSchema = z.preprocess(
  legacyYearToText,
  z
    .string({ error: PARTIAL_DATE_REQUIRED_ERROR })
    .transform((text, ctx) => {
      const result = parsePartialDate(text)
      if (!result.ok) {
        ctx.addIssue({ code: "custom", message: result.error })
        return z.NEVER
      }
      return result.value
    })
)

/** Entry type of a "tiền án, tiền sự" item that records an ended management. */
export const DIEN_QUAN_LY_KET_THUC = "dien_quan_ly_ket_thuc"
export const DIEN_QUAN_LY_KET_THUC_LABEL = "Diện quản lý đã kết thúc"

/**
 * Entry type of a "tiền án, tiền sự" item written when the community
 * sentence ("Thi hành án cộng đồng") is confirmed as ended.
 */
export const THI_HANH_AN_KET_THUC = "thi_hanh_an_ket_thuc"
export const THI_HANH_AN_KET_THUC_LABEL = "Tiền án: thi hành án cộng đồng"

const criminalEntrySchema = z.object({
  loaiMuc: z.undefined().optional(),
  hanhVi: z.string().trim().default(""),
  coQuanXuLy: z.string().trim().default(""),
  hinhThucXuLy: z.string().trim().default(""),
})

/**
 * Written only by the server when a management period is confirmed as ended
 * (see confirmManagementEnd). Not a criminal or violation record.
 */
const endedManagementEntrySchema = z.object({
  loaiMuc: z.literal(DIEN_QUAN_LY_KET_THUC),
  dienQuanLy: z.enum(["quan_ly_nguoi_su_dung", "sau_cai", "methadone"]),
  tuNgay: z.string().nullable().optional(),
  denNgay: z.string().nullable().optional(),
  soQuyetDinh: z.string().nullable().optional(),
  xacNhanBoi: z.string().nullable().optional(),
  xacNhanBoiEmail: z.string().nullable().optional(),
  xacNhanLuc: z.string(),
})

/** Written only by the server (see confirmCommunitySentenceEnd). */
const endedSentenceEntrySchema = z.object({
  loaiMuc: z.literal(THI_HANH_AN_KET_THUC),
  toiDanh: z.string().nullable().optional(),
  hinhPhat: z.string().nullable().optional(),
  tand: z.string().nullable().optional(),
  soBanAn: z.string().nullable().optional(),
  tuNgay: z.string().nullable().optional(),
  denNgay: z.string().nullable().optional(),
  xacNhanBoi: z.string().nullable().optional(),
  xacNhanBoiEmail: z.string().nullable().optional(),
  xacNhanLuc: z.string(),
})

export type EndedManagementEntry = z.infer<typeof endedManagementEntrySchema>
export type EndedSentenceEntry = z.infer<typeof endedSentenceEntrySchema>
export type CriminalEntry = z.infer<typeof criminalEntrySchema>
export type TienAnTienSuEntry =
  | CriminalEntry
  | EndedManagementEntry
  | EndedSentenceEntry

const tienAnTienSuSchema = z
  // The ended entries first: they are the ones with a `loaiMuc`.
  .array(
    z.union([
      endedManagementEntrySchema,
      endedSentenceEntrySchema,
      criminalEntrySchema,
    ])
  )
  // Criminal entries with nothing filled in are dropped.
  .transform((items) =>
    items.filter(
      (item) =>
        item.loaiMuc === DIEN_QUAN_LY_KET_THUC ||
        item.loaiMuc === THI_HANH_AN_KET_THUC ||
        [item.hanhVi, item.coQuanXuLy, item.hinhThucXuLy].some(Boolean)
    )
  )

/** True for an entry that records an ended management (not a criminal one). */
export function isEndedManagement(item: { loaiMuc?: unknown }): boolean {
  return (
    item.loaiMuc === DIEN_QUAN_LY_KET_THUC ||
    item.loaiMuc === THI_HANH_AN_KET_THUC
  )
}

/**
 * The real "tiền án, tiền sự" of a record: entries recording an ended
 * management are not part of it. Use this for every count, filter, statistic
 * and export of criminal or violation history.
 */
export function criminalHistory(
  items: readonly TienAnTienSuEntry[] | null | undefined
): CriminalEntry[] {
  return (items ?? []).filter(
    (item): item is CriminalEntry => !isEndedManagement(item)
  )
}

/** Empty text is stored as null, so that clearing the field is saved. */
const emptyAsNull = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    schema.nullable().optional()
  )

const doiTuongBaseSchema = z.object({
  khuPho: khuPhoSchema,
  hoTen: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  // Optional: empty text is stored as null.
  tenGoiKhac: emptyAsNull(z.string().trim()),
  namSinh: ngayThangNamSinhSchema,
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
  // "Thi hành án cộng đồng": only when loai includes "thi_hanh_an_cong_dong".
  thadToiDanh: emptyAsNull(
    z.string().trim().max(300, "Tội danh tối đa 300 ký tự")
  ),
  thadHinhPhat: emptyAsNull(
    z.string().trim().max(300, "Hình phạt tối đa 300 ký tự")
  ),
  thadTand: emptyAsNull(z.string().trim().max(200, "TAND xử tối đa 200 ký tự")),
  thadSoBanAn: emptyAsNull(
    z.string().trim().max(100, "Số bản án/quyết định tối đa 100 ký tự")
  ),
  thadTuNgay: emptyAsNull(z.iso.date({ error: "Từ ngày không hợp lệ" })),
  thadDenNgay: emptyAsNull(z.iso.date({ error: "Đến ngày không hợp lệ" })),
  tienAnTienSu: nullAsMissing(tienAnTienSuSchema.optional()),
  hinhAnh: hinhAnhSchema,
  ghiChu: nullAsMissing(
    z.string().trim().max(1000, "Ghi chú tối đa 1000 ký tự").optional()
  ),
})

type ManagementFields = {
  dienQuanLyTuNgay?: string | null
  dienQuanLyDenNgay?: string | null
}

/**
 * Period rule of "Diện quản lý": both dates are optional; when both are
 * filled in, "Đến ngày" must not be before "Từ ngày".
 */
function checkDienQuanLy(value: ManagementFields, ctx: z.RefinementCtx) {
  const { dienQuanLyTuNgay: tu, dienQuanLyDenNgay: den } = value
  if (tu && den && den < tu) {
    ctx.addIssue({
      code: "custom",
      path: ["dienQuanLyDenNgay"],
      message: "Đến ngày không được trước từ ngày",
    })
  }
}

type PeriodFields = ManagementFields & {
  thadTuNgay?: string | null
  thadDenNgay?: string | null
}

/** Both periods ("Ma túy" and "Thi hành án cộng đồng") share one rule. */
function checkPeriods(value: PeriodFields, ctx: z.RefinementCtx) {
  checkDienQuanLy(value, ctx)
  const { thadTuNgay: tu, thadDenNgay: den } = value
  if (tu && den && den < tu) {
    ctx.addIssue({
      code: "custom",
      path: ["thadDenNgay"],
      message: "Đến ngày không được trước từ ngày",
    })
  }
}

/** Fields a user can write. Validated on the client and on the server. */
export const doiTuongInputSchema = doiTuongBaseSchema.superRefine(checkPeriods)

export const doiTuongUpdateSchema = doiTuongBaseSchema
  .partial()
  .superRefine(checkPeriods)

export const doiTuongSchema = doiTuongBaseSchema.extend({
  id: z.string(),
  // Records created before this field existed have no alias.
  tenGoiKhac: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type DoiTuongInput = z.infer<typeof doiTuongInputSchema>
export type DoiTuong = z.infer<typeof doiTuongSchema>
