import { z } from "zod"

import {
  checkOrder,
  optionalDate,
  optionalText,
  requiredDate,
  requiredText,
  type OwnedRecord,
} from "./field-schemas"
import { tepListSchema, type TepDinhKem } from "./tep-types"

export const HIEN_NAY = "Hiện nay"

export const congTacInputSchema = z.preprocess(
  // In the Excel file "Hiện nay" is typed in the end date column.
  (value) => {
    const record = value as { denNgay?: unknown } | null
    return typeof record?.denNgay === "string" &&
      record.denNgay.normalize("NFC").trim().toLocaleLowerCase("vi") ===
        HIEN_NAY.toLocaleLowerCase("vi")
      ? { ...record, denNgay: null, hienNay: true }
      : value
  },
  z
    .object({
      tuNgay: requiredDate("Từ ngày"),
      hienNay: z.boolean().default(false),
      denNgay: optionalDate("Đến ngày"),
      donVi: requiredText("Đơn vị công tác"),
      chucVu: optionalText("Chức vụ"),
      capBac: optionalText("Cấp bậc", 100),
      nhiemVu: optionalText("Nhiệm vụ được giao", 2000),
      soQuyetDinh: optionalText("Số quyết định", 100),
      ngayQuyetDinh: optionalDate("Ngày quyết định"),
      coQuanBanHanh: optionalText("Cơ quan ban hành"),
      tepDinhKem: tepListSchema,
      ghiChu: optionalText("Ghi chú", 2000),
    })
    .superRefine((value, ctx) => {
      if (value.hienNay) return
      if (!value.denNgay) {
        ctx.addIssue({
          code: "custom",
          path: ["denNgay"],
          message: `Vui lòng nhập đến ngày hoặc chọn “${HIEN_NAY}”`,
        })
      }
      checkOrder(
        ctx,
        ["Từ ngày", value.tuNgay],
        ["Đến ngày", value.denNgay],
        "denNgay"
      )
    })
    .transform((value) => ({
      ...value,
      denNgay: value.hienNay ? null : value.denNgay,
    }))
)

export type CongTacInput = z.infer<typeof congTacInputSchema>
export type CongTac = Omit<CongTacInput, "tepDinhKem"> &
  OwnedRecord & { tepDinhKem?: TepDinhKem[] }
