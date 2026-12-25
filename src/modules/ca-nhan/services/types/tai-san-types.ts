import { z } from "zod"

import { parseMoney } from "@/lib/money-input"
import { nullAsMissing } from "@/lib/nullable-input"

import {
  checkOrder,
  optionalDate,
  optionalText,
  requiredText,
  requiredYear,
  type OwnedRecord,
} from "./field-schemas"
import { tepListSchema, type TepDinhKem } from "./tep-types"

export const TRANG_THAI_KE_KHAI = [
  { value: "ban_nhap", label: "Bản nháp" },
  { value: "da_hoan_thanh", label: "Đã hoàn thành" },
  { value: "da_nop", label: "Đã nộp" },
] as const

const TAI_SAN_MAX_COUNT = 200

// ---------- editable lists ----------

const mucSchema = z.object({
  /** Kept when the label is edited, so existing declarations follow. */
  value: z.string().regex(/^[a-z0-9_-]{1,40}$/, "Mã mục không hợp lệ"),
  label: requiredText("Tên mục", 100).refine(
    (label) => !/[|\r\n]/.test(label),
    "Tên mục không được chứa ký tự |"
  ),
})

const mucListSchema = z
  .array(mucSchema)
  .min(1, "Danh sách phải có ít nhất một mục")
  .max(50, "Tối đa 50 mục")
  .superRefine((items, ctx) => {
    const unique = (values: string[]) => new Set(values).size === values.length
    if (
      !unique(items.map((item) => item.value)) ||
      !unique(items.map((item) => item.label.toLocaleLowerCase("vi")))
    ) {
      ctx.addIssue({ code: "custom", message: "Danh sách có mục bị trùng" })
    }
  })

/** Asset groups and declaration types: every user edits their own lists. */
export const danhMucInputSchema = z.object({
  nhomTaiSan: mucListSchema,
  loaiKeKhai: mucListSchema,
})

export type DanhMucInput = z.infer<typeof danhMucInputSchema>
export type DanhMuc = DanhMucInput & OwnedRecord

/** The lists until the user changes them. */
export const DANH_MUC_MAC_DINH: DanhMucInput = {
  nhomTaiSan: [
    { value: "dat", label: "Đất" },
    { value: "nha_o_cong_trinh", label: "Nhà ở và công trình" },
    { value: "phuong_tien", label: "Phương tiện" },
    { value: "tien", label: "Tiền" },
    { value: "kim_loai_quy", label: "Kim loại quý" },
    { value: "co_phieu_giay_to", label: "Cổ phiếu và giấy tờ có giá" },
    { value: "tai_san_nuoc_ngoai", label: "Tài sản ở nước ngoài" },
    { value: "khac", label: "Khác" },
  ],
  loaiKeKhai: [
    { value: "lan_dau", label: "Kê khai lần đầu" },
    { value: "hang_nam", label: "Kê khai hàng năm" },
    { value: "bo_sung", label: "Kê khai bổ sung" },
    { value: "cong_tac_can_bo", label: "Kê khai phục vụ công tác cán bộ" },
  ],
}

// ---------- declarations ----------

const money = (label: string) =>
  z.preprocess(
    (value) =>
      value === "" || value === undefined
        ? null
        : typeof value === "string" || typeof value === "number"
          ? // Kept as it is when it is not an amount, so that it is reported.
            (parseMoney(value) ?? value)
          : value,
    z
      .number({ error: `${label} phải là số tiền nguyên, không âm (đồng)` })
      .int(`${label} phải là số tiền nguyên, không âm (đồng)`)
      .nonnegative(`${label} phải là số tiền nguyên, không âm (đồng)`)
      .nullable()
  )

const rowText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} tối đa ${max} ký tự`).default("")

const taiSanSchema = z.object({
  nhom: z.string({ error: "Vui lòng chọn nhóm tài sản" }).min(1, "Vui lòng chọn nhóm tài sản"),
  moTa: requiredText("Mô tả tài sản", 1000),
  nguoiDungTen: rowText("Người đứng tên", 200),
  giaTri: money("Giá trị"),
  giayTo: rowText("Giấy tờ chứng nhận", 500),
  ghiChu: rowText("Ghi chú", 1000),
})

/** Checks each row itself, so that the message can name the row. */
const taiSanListSchema = z
  .array(z.unknown())
  .max(TAI_SAN_MAX_COUNT, `Tối đa ${TAI_SAN_MAX_COUNT} tài sản`)
  .transform((rows, ctx) =>
    rows.flatMap((row, index) => {
      const parsed = taiSanSchema.safeParse(row)
      if (parsed.success) return [parsed.data]
      ctx.addIssue({
        code: "custom",
        message: `Tài sản ${index + 1}: ${parsed.error.issues[0].message}`,
      })
      return []
    })
  )

export const keKhaiInputSchema = z
  .object({
    nam: requiredYear("Năm kê khai"),
    loaiKeKhai: z
      .string({ error: "Vui lòng chọn loại kê khai" })
      .min(1, "Vui lòng chọn loại kê khai"),
    ngayKeKhai: optionalDate("Ngày kê khai"),
    trangThai: z.enum(["ban_nhap", "da_hoan_thanh", "da_nop"], {
      error: "Vui lòng chọn trạng thái",
    }),
    ngayNop: optionalDate("Ngày nộp"),
    noiNhan: optionalText("Nơi nhận", 300),
    taiSan: nullAsMissing(taiSanListSchema.optional()),
    tongThuNhap: money("Tổng thu nhập trong năm").optional(),
    bienDong: optionalText("Biến động tài sản", 5000),
    giaiTrinh: optionalText("Giải trình nguồn gốc", 5000),
    tepDinhKem: tepListSchema,
  })
  .superRefine((value, ctx) => {
    if (value.trangThai === "da_nop" && !value.ngayNop) {
      ctx.addIssue({
        code: "custom",
        path: ["ngayNop"],
        message: "Vui lòng nhập ngày nộp khi trạng thái là “Đã nộp”",
      })
    }
    checkOrder(
      ctx,
      ["Ngày kê khai", value.ngayKeKhai],
      ["Ngày nộp", value.ngayNop],
      "ngayNop"
    )
  })

export type KeKhaiInput = z.infer<typeof keKhaiInputSchema>
export type TaiSan = z.infer<typeof taiSanSchema>
export type KeKhai = Omit<KeKhaiInput, "tepDinhKem"> &
  OwnedRecord & { tepDinhKem?: TepDinhKem[] }
