import { z } from "zod"

import {
  optionalDate,
  optionalText,
  requiredText,
  requiredYear,
  type OwnedRecord,
} from "./field-schemas"
import { tepListSchema, type TepDinhKem } from "./tep-types"

export const khenThuongInputSchema = z.object({
  nam: requiredYear("Năm"),
  hinhThuc: requiredText("Hình thức khen thưởng"),
  danhHieu: optionalText("Danh hiệu"),
  noiDung: optionalText("Nội dung thành tích", 2000),
  capKhenThuong: optionalText("Cấp khen thưởng", 100),
  soQuyetDinh: optionalText("Số quyết định", 100),
  ngayQuyetDinh: optionalDate("Ngày quyết định"),
  coQuanBanHanh: optionalText("Cơ quan ban hành"),
  tepDinhKem: tepListSchema,
  ghiChu: optionalText("Ghi chú", 2000),
})

export type KhenThuongInput = z.infer<typeof khenThuongInputSchema>
export type KhenThuong = Omit<KhenThuongInput, "tepDinhKem"> &
  OwnedRecord & { tepDinhKem?: TepDinhKem[] }
