// SERVER ONLY. Photos and map locations are deliberately not in the file.
import {
  khuPhoSheetColumn,
  normalizeText,
  optionColumn,
  textColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { formatDate } from "@/lib/format"

import {
  LOAI_HINH_CO_SO,
  LOAI_NGANH_ANTT,
  TRANG_THAI_CO_SO,
  coSoInputSchema,
  type CoSo,
  type CoSoInput,
} from "./types/co-so-types"

export const coSoSheet: SheetSpec<CoSo, CoSoInput> = {
  sheetName: "Cơ sở kinh doanh",
  fileName: "co-so-kinh-doanh",
  schema: coSoInputSchema,
  columns: [
    khuPhoSheetColumn<CoSo>(),
    textColumn("tenCoSo", "Tên cơ sở", { required: true, width: 30 }),
    textColumn("chuCoSo", "Chủ cơ sở", { required: true }),
    textColumn("soDienThoai", "Số điện thoại", {
      required: true,
      asText: true,
      // Excel drops the leading 0 when the cell was typed as a number.
      parse: (text) => (/^[1-9]\d{8}$/.test(text) ? `0${text}` : text),
    }),
    textColumn("diaChi", "Địa chỉ", { required: true, width: 36 }),
    textColumn("nganhNghe", "Ngành nghề", { required: true }),
    optionColumn("trangThai", "Trạng thái", TRANG_THAI_CO_SO),
    optionColumn("loaiHinh", "Loại hình cơ sở", LOAI_HINH_CO_SO),
    optionColumn("loaiNganhAntt", "Loại ngành nghề ANTT", LOAI_NGANH_ANTT, {
      emptyValue: "",
      required: false,
    }),
    textColumn("soGiayChungNhan", "Số GCN ANTT"),
    textColumn("ngayCap", "Ngày cấp (ngày/tháng/năm)", {
      asText: true,
      width: 26,
      value: (record) => formatDate(record.ngayCap),
      // 5/3/2025 -> 2025-03-05; date cells already arrive as yyyy-mm-dd.
      parse: (text) =>
        text.replace(
          /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
          (_, day: string, month: string, year: string) =>
            `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
        ),
    }),
  ],
  // The same name at the same address in one neighborhood.
  duplicateKey: (record) =>
    [record.khuPho, record.tenCoSo, record.diaChi].map(normalizeText).join("|"),
}
