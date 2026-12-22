// SERVER ONLY. Photos are deliberately not in the file.
import {
  khuPhoSheetColumn,
  optionColumn,
  textColumn,
  type SheetColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { updatedAtLabel } from "@/lib/updated-at"

import {
  CHUC_DANH_ANCS,
  CHUC_VU,
  banDieuHanhInputSchema,
  type BanDieuHanh,
  type BanDieuHanhInput,
} from "./types/ban-dieu-hanh-types"

const namSinhColumn: SheetColumn<BanDieuHanh> = {
  key: "namSinh",
  header: "Sinh năm",
  value: (record) => record.namSinh ?? "",
  parse: (text) => {
    if (!text) return undefined
    const number = Number(text)
    if (!Number.isInteger(number)) {
      throw new Error(`Sinh năm "${text}" không phải là số`)
    }
    return number
  },
}

export const banDieuHanhSheet: SheetSpec<BanDieuHanh, BanDieuHanhInput> = {
  sheetName: "BĐH Khu phố",
  fileName: "ban-dieu-hanh-khu-pho",
  schema: banDieuHanhInputSchema,
  templateInputOnly: true,
  columns: [
    khuPhoSheetColumn<BanDieuHanh>(),
    // Export only: the server sets the date, so an imported one is ignored.
    { key: "updatedAt", header: "Ngày cập nhật", value: updatedAtLabel },
    textColumn("hoTen", "Họ tên", { required: true, width: 26 }),
    namSinhColumn,
    textColumn("noiThuongTru", "Nơi thường trú", { width: 36 }),
    textColumn("soCccd", "Số CCCD", {
      asText: true,
      // Excel drops the leading zeros when the cell was typed as a number.
      parse: (text) =>
        /^\d{10,11}$/.test(text) ? text.padStart(12, "0") : text,
    }),
    optionColumn("chucVu", "Chức vụ", CHUC_VU),
    {
      ...optionColumn<BanDieuHanh>("chucDanhAncs", "Chức danh ANCS", CHUC_DANH_ANCS, {
        emptyValue: "",
        required: false,
      }),
      // Only ANCS members have one.
      value: (record) =>
        record.chucVu === "ancs"
          ? (CHUC_DANH_ANCS.find((o) => o.value === record.chucDanhAncs)
              ?.label ?? "")
          : "",
    },
    textColumn("soDienThoai", "Số điện thoại", {
      asText: true,
      parse: (text) => (/^\d{9}$/.test(text) ? `0${text}` : text),
    }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
  ],
  // The citizen ID is unique; rows without one are never duplicates.
  duplicateKey: (record) => record.soCccd || null,
}
