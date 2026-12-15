// SERVER ONLY.
import {
  khuPhoSheetColumn,
  numberColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"

import { danCuKey } from "./dan-cu-repository"
import { danCuInputSchema, type DanCu, type DanCuInput } from "./types/dan-cu-types"

export const danCuSheet: SheetSpec<DanCu, DanCuInput> = {
  sheetName: "Dân cư",
  fileName: "dan-cu",
  schema: danCuInputSchema,
  columns: [
    khuPhoSheetColumn<DanCu>(),
    numberColumn("thang", "Tháng"),
    numberColumn("nam", "Năm"),
    numberColumn("soHo", "Số hộ"),
    numberColumn("soThuongTru", "Thường trú"),
    numberColumn("soTamTru", "Tạm trú"),
    // Export only.
    {
      key: "tongNhanKhau",
      header: "Tổng nhân khẩu",
      value: (record) => record.soThuongTru + record.soTamTru,
    },
  ],
  duplicateKey: danCuKey,
}
