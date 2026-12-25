import { z } from "zod"

import {
  CAP_BAC_HAM,
  capBacTheoDien,
  DIEN_CAP_BAC,
  thuTuCapBac,
  type CapBacHam,
  type DienCapBac,
} from "@/config/cap-bac-ham"
import { labelOf } from "@/lib/format"

import {
  checkNotFuture,
  checkOrder,
  emptyAsNull,
  optionalDate,
  optionalText,
  requiredDate,
  requiredText,
  type OwnedRecord,
} from "./field-schemas"
import { tepListSchema, type TepDinhKem } from "./tep-types"

export const HINH_THUC_THANG_CAP = [
  { value: "phong", label: "Phong cấp bậc hàm" },
  { value: "dung_thoi_han", label: "Thăng đúng thời hạn" },
  { value: "truoc_thoi_han", label: "Thăng trước thời hạn" },
  { value: "vuot_bac", label: "Thăng vượt bậc" },
  { value: "giang_cap", label: "Giáng cấp bậc hàm" },
] as const

export type HinhThucThangCap = (typeof HINH_THUC_THANG_CAP)[number]["value"]

/** Also called with unfinished form values, hence `unknown`. */
export const canLyDo = (hinhThuc: unknown) =>
  ["truoc_thoi_han", "vuot_bac", "giang_cap"].includes(String(hinhThuc))

/** Only a first appointment ("Phong") may have no previous rank. */
export const canCapBacCu = (hinhThuc: unknown) =>
  Boolean(hinhThuc) && hinhThuc !== "phong"

const valuesOf = <T extends string>(options: readonly { value: T }[]) =>
  options.map((option) => option.value) as [T, ...T[]]

const capBac = (error: string) =>
  z.enum(valuesOf<CapBacHam>(CAP_BAC_HAM), { error })

export const thangCapInputSchema = z
  .object({
    dien: z.enum(valuesOf<DienCapBac>(DIEN_CAP_BAC), {
      error: "Vui lòng chọn diện",
    }),
    hinhThuc: z.enum(valuesOf<HinhThucThangCap>(HINH_THUC_THANG_CAP), {
      error: "Vui lòng chọn hình thức",
    }),
    capBacCu: emptyAsNull(capBac("Cấp bậc hàm cũ không hợp lệ")),
    capBacMoi: capBac("Vui lòng chọn cấp bậc hàm mới"),
    soQuyetDinh: requiredText("Số quyết định", 100),
    ngayQuyetDinh: requiredDate("Ngày quyết định"),
    nguoiKy: optionalText("Người/cơ quan ký quyết định"),
    ngayHuong: requiredDate("Ngày hưởng cấp bậc hàm"),
    chucVu: optionalText("Chức vụ"),
    donVi: optionalText("Đơn vị"),
    lyDo: optionalText("Thành tích/lý do", 2000),
    ngayDenHanTuNhap: optionalDate("Ngày đến hạn tự nhập"),
    lyDoTuNhap: optionalText("Lý do tự nhập ngày đến hạn", 500),
    tepDinhKem: tepListSchema,
    ghiChu: optionalText("Ghi chú", 2000),
  })
  .superRefine((value, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message })

    if (!capBacTheoDien(value.dien).some((c) => c.value === value.capBacMoi)) {
      issue(
        "capBacMoi",
        `Cấp bậc hàm ${labelOf(CAP_BAC_HAM, value.capBacMoi)} không thuộc diện đã chọn`
      )
    }
    if (value.capBacCu) {
      const step = thuTuCapBac(value.capBacMoi) - thuTuCapBac(value.capBacCu)
      if (value.hinhThuc === "giang_cap" ? step >= 0 : step <= 0) {
        issue(
          "capBacMoi",
          `Cấp bậc hàm mới phải ${value.hinhThuc === "giang_cap" ? "thấp" : "cao"} hơn cấp bậc hàm cũ`
        )
      }
    } else if (canCapBacCu(value.hinhThuc)) {
      issue("capBacCu", "Vui lòng chọn cấp bậc hàm cũ")
    }
    if (canLyDo(value.hinhThuc) && !value.lyDo) {
      issue("lyDo", "Vui lòng nhập thành tích/lý do")
    }
    // The other two "Diện" have no computed date to override.
    if (
      value.dien === "nghiep_vu" &&
      value.ngayDenHanTuNhap &&
      !value.lyDoTuNhap
    ) {
      issue("lyDoTuNhap", "Vui lòng nhập lý do tự nhập ngày đến hạn")
    }
    checkNotFuture(ctx, "Ngày quyết định", value.ngayQuyetDinh, "ngayQuyetDinh")
    checkOrder(
      ctx,
      ["Ngày hưởng cấp bậc hàm", value.ngayHuong],
      ["Ngày đến hạn tự nhập", value.ngayDenHanTuNhap],
      "ngayDenHanTuNhap"
    )
  })

export type ThangCapInput = z.infer<typeof thangCapInputSchema>
export type ThangCap = Omit<ThangCapInput, "tepDinhKem"> &
  OwnedRecord & { tepDinhKem?: TepDinhKem[] }
