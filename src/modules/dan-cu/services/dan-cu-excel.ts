// SERVER ONLY.
import { khuPhoLabel } from "@/config/khu-pho"
import {
  khuPhoSheetColumn,
  numberColumn,
  type SheetColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"

import { dateLabel, todayInVietnam, tongHo, tongNhanKhau } from "./dan-cu-periods"
import { danCuKey } from "./dan-cu-repository"
import { danCuInputSchema, type DanCu, type DanCuInput } from "./types/dan-cu-types"

type CountKey = "soThuongTru" | "hoThuongTru" | "soTamTru" | "hoTamTru"

/** The column must be in the file, but its cells may be empty or "—". */
function countColumn(key: CountKey, header: string): SheetColumn<DanCu> {
  const column = numberColumn<DanCu>(key, header)
  return {
    ...column,
    value: (record) => record[key] ?? "—",
    parse: (text) => (text === "—" ? undefined : column.parse!(text)),
  }
}

export const danCuSheet: SheetSpec<DanCu, DanCuInput> = {
  sheetName: "Dân cư",
  fileName: "dan-cu",
  schema: danCuInputSchema,
  columns: [
    khuPhoSheetColumn<DanCu>(),
    // Export only: the date is the import date, the totals are derived.
    { key: "ngayCapNhat", header: "Ngày cập nhật", value: dateLabel },
    {
      key: "tongNhanKhau",
      header: "Tổng nhân khẩu",
      value: (record) => tongNhanKhau(record) ?? "—",
    },
    {
      key: "tongHo",
      header: "Tổng hộ",
      value: (record) => tongHo(record) ?? "—",
    },
    countColumn("soThuongTru", "Nhân khẩu thường trú"),
    countColumn("hoThuongTru", "Hộ thường trú"),
    countColumn("soTamTru", "Nhân khẩu tạm trú"),
    countColumn("hoTamTru", "Hộ tạm trú"),
  ],
  templateInputOnly: true,
  duplicateKey: danCuKey,
  replace: {
    prepare: (input) => ({ ...input, ngayCapNhat: todayInVietnam() }),
    message: (inputs) =>
      `Hôm nay đã có số liệu của khu phố ${inputs
        .map((input) => khuPhoLabel(input.khuPho))
        .join(", ")}. Cập nhật bằng số liệu trong tệp?`,
  },
}
