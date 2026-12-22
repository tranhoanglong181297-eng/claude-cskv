import { z } from "zod"

import { khuPhoLabel, khuPhoSchema } from "@/config/khu-pho"
import { hinhAnhListSchema } from "@/lib/image-input"
import { nullAsMissing } from "@/lib/nullable-input"

export const CHUC_VU = [
  { value: "bi_thu", label: "Bí thư" },
  { value: "truong_khu_pho", label: "Trưởng khu phố" },
  { value: "truong_ban_mt", label: "Trưởng ban MT" },
  { value: "pho_truong_ban_mt", label: "Phó Trưởng ban MT" },
  { value: "ancs", label: "ANCS" },
] as const

/** Sub-position, only for "ANCS". */
export const CHUC_DANH_ANCS = [
  { value: "to_truong", label: "Tổ trưởng" },
  { value: "to_pho", label: "Tổ phó" },
  { value: "to_vien", label: "Tổ viên" },
] as const

export type ChucVu = (typeof CHUC_VU)[number]["value"]
export type ChucDanhAncs = (typeof CHUC_DANH_ANCS)[number]["value"]

const CHUC_VU_VALUES = CHUC_VU.map((option) => option.value) as [
  ChucVu,
  ...ChucVu[],
]
const CHUC_DANH_VALUES = CHUC_DANH_ANCS.map((option) => option.value) as [
  ChucDanhAncs,
  ...ChucDanhAncs[],
]

const CHUC_DANH_ERROR = "Vui lòng chọn chức danh ANCS"
const CURRENT_YEAR = new Date().getFullYear()

/** "ANCS - Tổ trưởng" for ANCS members, otherwise the position name. */
export function formatChucVu(record: {
  chucVu?: string | null
  chucDanhAncs?: string | null
}): string {
  const chucVu = CHUC_VU.find((option) => option.value === record.chucVu)
  if (!chucVu) return ""
  const chucDanh = CHUC_DANH_ANCS.find(
    (option) => option.value === record.chucDanhAncs
  )
  return record.chucVu === "ancs" && chucDanh
    ? `${chucVu.label} - ${chucDanh.label}`
    : chucVu.label
}

/**
 * Rank of a position: non-ANCS positions first (all equal, so their entry
 * order is kept), then ANCS - Tổ trưởng, Tổ phó, Tổ viên.
 */
export function chucVuRank(record: {
  chucVu?: string | null
  chucDanhAncs?: string | null
}): number {
  if (record.chucVu !== "ancs") return 0
  const index = CHUC_DANH_ANCS.findIndex(
    (option) => option.value === record.chucDanhAncs
  )
  return 1 + (index === -1 ? CHUC_DANH_ANCS.length : index)
}

const khuPhoCollator = new Intl.Collator("vi")

/**
 * Default order: neighborhood A → Z (Vietnamese collation), then position
 * rank. Array.prototype.sort is stable, so equal rows keep their entry order.
 */
export function sortBanDieuHanh<T extends BanDieuHanhSortable>(
  records: T[]
): T[] {
  return [...records].sort(
    (a, b) =>
      khuPhoCollator.compare(khuPhoLabel(a.khuPho), khuPhoLabel(b.khuPho)) ||
      chucVuRank(a) - chucVuRank(b)
  )
}

type BanDieuHanhSortable = {
  khuPho: string
  chucVu?: string | null
  chucDanhAncs?: string | null
}

/** Empty text is stored as null, so that clearing the field is saved. */
const emptyAsNull = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    schema.nullable().optional()
  )

const banDieuHanhBaseSchema = z.object({
  khuPho: khuPhoSchema,
  hoTen: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  namSinh: emptyAsNull(
    z
      .number({ error: "Sinh năm không hợp lệ" })
      .int("Sinh năm không hợp lệ")
      .min(1000, "Sinh năm phải gồm 4 chữ số")
      .max(CURRENT_YEAR, "Sinh năm không hợp lệ")
  ),
  noiThuongTru: nullAsMissing(z.string().trim().optional()),
  // Text, not a number: leading zeros matter. Empty is stored as null.
  soCccd: z
    .string()
    .trim()
    .regex(/^(\d{12})?$/, "Số CCCD phải gồm đúng 12 chữ số")
    .transform((value) => value || null)
    .nullable()
    .optional(),
  chucVu: z.enum(CHUC_VU_VALUES, { error: "Vui lòng chọn chức vụ" }),
  // Required for ANCS, otherwise cleared (see the refine below).
  chucDanhAncs: emptyAsNull(z.enum(CHUC_DANH_VALUES, { error: CHUC_DANH_ERROR })),
  soDienThoai: z
    .string()
    .trim()
    .regex(/^(\d{10})?$/, "Số điện thoại phải gồm đúng 10 chữ số")
    .transform((value) => value || null)
    .nullable()
    .optional(),
  ghiChu: nullAsMissing(
    z.string().trim().max(1000, "Ghi chú tối đa 1000 ký tự").optional()
  ),
  // Ids of the stored photos, or data URLs for new uploads.
  hinhAnh: nullAsMissing(hinhAnhListSchema),
})

type ChucVuFields = { chucVu?: string; chucDanhAncs?: string | null }

/** ANCS needs a sub-position; for any other position it is cleared. */
function checkChucDanh(value: ChucVuFields, ctx: z.RefinementCtx) {
  if (value.chucVu === "ancs" && !value.chucDanhAncs) {
    ctx.addIssue({
      code: "custom",
      path: ["chucDanhAncs"],
      message: CHUC_DANH_ERROR,
    })
  }
}

/** Fields a user can write. Validated on the client and on the server. */
export const banDieuHanhInputSchema = banDieuHanhBaseSchema
  .superRefine(checkChucDanh)
  .transform((value) => ({
    ...value,
    chucDanhAncs: value.chucVu === "ancs" ? value.chucDanhAncs : null,
  }))

export const banDieuHanhUpdateSchema = banDieuHanhBaseSchema.partial()

export const banDieuHanhSchema = banDieuHanhBaseSchema.extend({
  id: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type BanDieuHanhInput = z.infer<typeof banDieuHanhInputSchema>
export type BanDieuHanh = z.infer<typeof banDieuHanhSchema>

/** Citizen ID and photos are private: only admins may see them. */
export function withoutPrivateData<T extends BanDieuHanh>(record: T): T {
  const copy = { ...record }
  delete copy.soCccd
  delete copy.hinhAnh
  return copy
}
