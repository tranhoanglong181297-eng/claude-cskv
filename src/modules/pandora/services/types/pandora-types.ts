import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { HINH_ANH_MAX_COUNT, imageValueSchema } from "@/lib/image-input"
import { nullAsMissing } from "@/lib/nullable-input"
import { parsePartialDate } from "@/lib/partial-date"
import { GIOI_TINH } from "@/modules/doi-tuong/services/types/doi-tuong-types"

export const TRANG_THAI_DIEN_BIEN = [
  { value: "chua_xac_minh", label: "Chưa xác minh" },
  { value: "da_xac_minh", label: "Đã xác minh" },
] as const

export const VAI_TRO = [
  { value: "nghi_pham", label: "Nghi phạm" },
  { value: "nhan_chung", label: "Nhân chứng" },
  { value: "bi_hai", label: "Bị hại" },
  { value: "khac", label: "Khác" },
] as const

/** State of a case profile; only "dang_mo" can be read and edited normally. */
export const TINH_TRANG = [
  { value: "cho_duyet", label: "Chờ duyệt" },
  { value: "dang_mo", label: "Đã duyệt" },
  { value: "den_han", label: "Đến hạn rà soát" },
  { value: "da_dong", label: "Đã đóng" },
] as const

export type TinhTrang = (typeof TINH_TRANG)[number]["value"]

export const HANH_DONG = [
  { value: "duyet", label: "Phê duyệt" },
  { value: "gia_han", label: "Gia hạn" },
  { value: "dong", label: "Đóng hồ sơ" },
] as const

/** Longest typed name of a subject. */
const TEN_DOI_TUONG_MAX = 100

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `Vui lòng nhập ${label.toLocaleLowerCase("vi")}` })
    .trim()
    .min(1, `Vui lòng nhập ${label.toLocaleLowerCase("vi")}`)
    .max(max, `${label} tối đa ${max} ký tự`)

const optionalText = (label: string, max: number) =>
  nullAsMissing(
    z.string().trim().max(max, `${label} tối đa ${max} ký tự`).optional()
  )

/** A text of a list entry; missing is "". */
const itemText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} tối đa ${max} ký tự`).default("")

const itemDate = z
  .union([z.literal(""), z.iso.date()], { error: "Ngày không hợp lệ" })
  .default("")

/** A list whose completely empty entries are dropped. */
const entries = <T extends z.ZodType<Record<string, string>>>(
  item: T,
  label: string,
  max: number
) =>
  nullAsMissing(
    z
      .array(item)
      .max(max, `${label}: tối đa ${max} mục`)
      .transform((items) =>
        items.filter((entry) => Object.values(entry).some(Boolean))
      )
      .optional()
  )

const nguoiQuanHeSchema = z.object({
  hoTen: itemText("Họ tên", 100),
  moiQuanHe: itemText("Mối quan hệ", 100),
  ghiChu: itemText("Ghi chú", 500),
})

const truongTuyChinhSchema = z.object({
  ten: itemText("Tên trường", 100),
  giaTri: itemText("Nội dung", 1000),
})

const hinhAnhSchema = z.object({
  anh: imageValueSchema.min(1, "Hình ảnh không hợp lệ"),
  ghiChu: itemText("Chú thích ảnh", 300),
  ngay: itemDate,
  nguon: itemText("Nguồn ảnh", 200),
})

const dienBienSchema = z.object({
  /** Set by the server; identifies the entry when the profile is saved. */
  id: z.string().default(""),
  ngay: z.iso.date({ error: "Diễn biến: vui lòng nhập ngày" }),
  noiDung: z
    .string({ error: "Diễn biến: vui lòng nhập nội dung" })
    .trim()
    .min(1, "Diễn biến: vui lòng nhập nội dung")
    .max(2000, "Diễn biến: nội dung tối đa 2000 ký tự"),
  nguon: itemText("Nguồn", 200),
  trangThai: z
    .enum(["chua_xac_minh", "da_xac_minh"])
    .default("chua_xac_minh"),
  /** Account that added the entry; always replaced by the server. */
  nguoiNhap: z.string().default(""),
})

/**
 * Fields a user can write. Validated on the client and on the server. No
 * defaults on the top level: a partial update must not clear other fields.
 */
const pandoraFields = z.object({
  /** Missing means "doi_tuong"; "vu_viec" profiles need an approval. */
  loaiHoSo: nullAsMissing(
    z
      .enum(["doi_tuong", "vu_viec"], { error: "Loại hồ sơ không hợp lệ" })
      .optional()
  ),
  soVuViec: optionalText("Số vụ việc", 100),
  vaiTro: nullAsMissing(
    z
      .union([z.literal(""), z.enum(VAI_TRO.map((option) => option.value))])
      .optional()
  ),
  // No longer in the form; kept so that saved values survive an edit. One typed
  // name, or the link of an older profile to an "Đối tượng" record.
  doiTuong: nullAsMissing(
    z
      .array(
        z
          .object({
            doiTuongId: z.string().default(""),
            ten: z.string().trim().default(""),
          })
          .refine(
            (item) => item.doiTuongId || item.ten.length <= TEN_DOI_TUONG_MAX,
            `Họ tên đối tượng tối đa ${TEN_DOI_TUONG_MAX} ký tự`
          )
      )
      .max(1, "Chỉ được nhập một đối tượng")
      .transform((items) => items.filter((i) => i.doiTuongId || i.ten))
      .optional()
  ),
  khuPho: nullAsMissing(khuPhoSchema.optional()),
  // Required for case profiles only (see pandoraInputSchema).
  canCu: optionalText("Căn cứ pháp lý / Số hồ sơ", 300),
  mucDich: optionalText("Mục đích", 1000),
  canBo: optionalText("Cán bộ phụ trách", 100),
  ngayRaSoat: nullAsMissing(
    z.iso.date({ error: "Ngày rà soát không hợp lệ" }).optional()
  ),

  hoTen: requiredText("Họ và tên", 100),
  tenGoiKhac: optionalText("Tên gọi khác", 200),
  ngaySinh: nullAsMissing(
    z
      .string()
      .trim()
      .transform((text, ctx) => {
        if (!text) return ""
        const result = parsePartialDate(text)
        if (result.ok) return result.value
        ctx.addIssue({ code: "custom", message: result.error })
        return z.NEVER
      })
      .optional()
  ),
  gioiTinh: nullAsMissing(
    z
      .union([
        z.literal(""),
        z.enum(GIOI_TINH.map((option) => option.value)),
      ])
      .optional()
  ),
  soCccd: nullAsMissing(
    z
      .string()
      .trim()
      .regex(/^(\d{12})?$/, "Số CCCD phải gồm đúng 12 chữ số")
      .optional()
  ),
  diaChi: optionalText("Địa chỉ", 300),
  soDienThoai: optionalText("Số điện thoại", 100),
  ngheNghiep: optionalText("Nghề nghiệp", 200),
  hocVan: optionalText("Trình độ học vấn", 200),
  truongTuyChinh: entries(truongTuyChinhSchema, "Thông tin bổ sung", 30),

  giaDinh: entries(nguoiQuanHeSchema, "Gia đình", 50),
  banBe: entries(nguoiQuanHeSchema, "Bạn bè", 50),
  nguoiLienQuan: entries(nguoiQuanHeSchema, "Người liên quan", 50),

  soThich: optionalText("Sở thích", 2000),
  thoiQuen: optionalText("Thói quen", 2000),
  noiThuongLui: optionalText("Nơi thường lui tới", 2000),
  phuongTien: optionalText("Phương tiện", 1000),

  diemManh: optionalText("Điểm mạnh", 2000),
  diemYeu: optionalText("Điểm yếu", 2000),
  ghiChu: optionalText("Ghi chú", 5000),

  hinhAnh: nullAsMissing(
    z
      .array(hinhAnhSchema)
      .max(HINH_ANH_MAX_COUNT, `Tối đa ${HINH_ANH_MAX_COUNT} hình ảnh`)
      .optional()
  ),
  dienBien: nullAsMissing(
    z.array(dienBienSchema).max(100, "Tối đa 100 diễn biến").optional()
  ),
})

type CaseFields = { loaiHoSo?: string; vaiTro?: string }

export const isCaseProfile = (record: CaseFields) =>
  record.loaiHoSo === "vu_viec"

/** Shown of a locked profile: only what justifies it. */
export const SUMMARY_FIELDS: ReadonlySet<string> = new Set([
  "id",
  "createdAt",
  "updatedAt",
  "createdBy",
  "nguoiTao",
  "nguoiCapNhat",
  "trangThai",
  "lichSu",
  "loaiHoSo",
  "soVuViec",
  "vaiTro",
  "doiTuong",
  "khuPho",
  "canCu",
  "mucDich",
  "canBo",
  "ngayRaSoat",
  "hoTen",
])

/**
 * All that is kept about witnesses, victims and others: identity, contact
 * details and case entries. A field added later is excluded until listed here.
 */
export const LIMITED_FIELDS: ReadonlySet<string> = new Set([
  ...SUMMARY_FIELDS,
  "tenGoiKhac",
  "ngaySinh",
  "gioiTinh",
  "soCccd",
  "diaChi",
  "soDienThoai",
  "dienBien",
])

/** Whether only LIMITED_FIELDS may be kept and shown. */
export const isLimitedProfile = (record: CaseFields) =>
  isCaseProfile(record) && record.vaiTro !== "nghi_pham"

/** What the approver approved; fixed once a case profile is saved. */
export const APPROVED_FIELDS = [
  "soVuViec",
  "vaiTro",
  "canCu",
  "mucDich",
  "ngayRaSoat",
  "hoTen",
] as const

/** A case profile also needs everything its approval is based on. */
export const pandoraInputSchema = pandoraFields.superRefine((input, ctx) => {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message })

  if (!isCaseProfile(input)) return
  if (!input.soVuViec) issue("soVuViec", "Vui lòng nhập số vụ việc")
  if (!input.canCu) issue("canCu", "Vui lòng nhập căn cứ pháp lý / số hồ sơ")
  if (!input.mucDich) issue("mucDich", "Vui lòng nhập mục đích")
  if (!input.ngayRaSoat) issue("ngayRaSoat", "Vui lòng nhập ngày rà soát")
  if (!input.vaiTro) issue("vaiTro", "Vui lòng chọn vai trò trong vụ việc")
  else if (isLimitedProfile(input)) {
    for (const [name, value] of Object.entries(input)) {
      if (!LIMITED_FIELDS.has(name) && value?.length) {
        issue(name, "Chỉ được lưu mục này cho nghi phạm")
      }
    }
  }
})

export const pandoraUpdateSchema = pandoraFields.partial()

const lyDoSchema = requiredText("Lý do", 1000)

/** Decision of an approver on a case profile. */
export const quyetDinhSchema = z.discriminatedUnion("hanhDong", [
  z.object({ hanhDong: z.literal("duyet") }),
  z.object({
    hanhDong: z.literal("gia_han"),
    lyDo: lyDoSchema,
    ngayRaSoat: z.iso.date({ error: "Vui lòng nhập ngày rà soát mới" }),
  }),
  z.object({ hanhDong: z.literal("dong"), lyDo: lyDoSchema }),
])

export type QuyetDinh = z.infer<typeof quyetDinhSchema>

export type PandoraInput = z.infer<typeof pandoraInputSchema>
export type DienBien = z.infer<typeof dienBienSchema>

export type Pandora = PandoraInput & {
  id: string
  /** Case profiles; written only by the server. */
  trangThai?: "cho_duyet" | "da_duyet" | "da_dong"
  /** Every decision, oldest first. */
  lichSu?: {
    hanhDong: QuyetDinh["hanhDong"]
    nguoi: string
    luc: string
    lyDo: string
    /** Review date in force after the decision. */
    ngayRaSoat: string
  }[]
  /** The next three are computed for each request, never stored. */
  tinhTrang?: TinhTrang | ""
  /** Only SUMMARY_FIELDS were sent. */
  noiDungKhoa?: boolean
  /** The current user may approve, extend or close it. */
  coTheDuyet?: boolean
  /** `hinhAnh` is empty for users who may not see photos. */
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
