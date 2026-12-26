import { z } from "zod"

import {
  coQuyetDinhDanhHieu,
  DANH_HIEU_THI_DUA,
  XEP_LOAI_CONG_VIEC,
  type DanhHieuThiDua,
  type XepLoaiCongViec,
} from "@/config/xep-loai-hang-nam"

import {
  checkNotFuture,
  optionalDate,
  optionalText,
  requiredYear,
  type OwnedRecord,
} from "./field-schemas"
import { tepListSchema, type TepDinhKem } from "./tep-types"

const valuesOf = <T extends string>(options: readonly { value: T }[]) =>
  options.map((option) => option.value) as [T, ...T[]]

export const xepLoaiInputSchema = z
  .object({
    nam: requiredYear("Năm"),
    danhHieu: z.enum(valuesOf<DanhHieuThiDua>(DANH_HIEU_THI_DUA), {
      error: "Vui lòng chọn danh hiệu thi đua",
    }),
    soQuyetDinhDanhHieu: optionalText("Số quyết định", 100),
    ngayQuyetDinhDanhHieu: optionalDate("Ngày quyết định"),
    coQuanQuyetDinhDanhHieu: optionalText("Cơ quan quyết định"),
    xepLoai: z.enum(valuesOf<XepLoaiCongViec>(XEP_LOAI_CONG_VIEC), {
      error: "Vui lòng chọn xếp loại công việc",
    }),
    soQuyetDinhXepLoai: optionalText("Số quyết định", 100),
    ngayQuyetDinhXepLoai: optionalDate("Ngày quyết định"),
    coQuanQuyetDinhXepLoai: optionalText("Cơ quan quyết định"),
    tepDinhKem: tepListSchema,
    ghiChu: optionalText("Ghi chú", 2000),
  })
  // Empty values, not undefined: an update must overwrite the saved decision.
  .transform((value) =>
    coQuyetDinhDanhHieu(value.danhHieu)
      ? value
      : {
          ...value,
          soQuyetDinhDanhHieu: "",
          ngayQuyetDinhDanhHieu: null,
          coQuanQuyetDinhDanhHieu: "",
        }
  )
  .superRefine((value, ctx) => {
    for (const key of [
      "ngayQuyetDinhDanhHieu",
      "ngayQuyetDinhXepLoai",
    ] as const) {
      checkNotFuture(ctx, "Ngày quyết định", value[key], key)
    }
  })

export type XepLoaiInput = z.infer<typeof xepLoaiInputSchema>
export type XepLoai = Omit<XepLoaiInput, "tepDinhKem"> &
  OwnedRecord & { tepDinhKem?: TepDinhKem[] }
