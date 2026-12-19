// SERVER ONLY. Photos are deliberately not in the file (as in CSKD).
import {
  khuPhoSheetColumn,
  normalizeText,
  textColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { updatedAtLabel } from "@/lib/updated-at"

import {
  diaDiemInputSchema,
  type DiaDiem,
  type DiaDiemInput,
} from "./types/dia-diem-types"

/** Empty cell = null; anything else must be a number in the given range. */
const optionalCoordinate = (header: string, limit: number) => (text: string) => {
  if (!text) return null
  const number = Number(text.replace(",", "."))
  if (!Number.isFinite(number) || Math.abs(number) > limit) {
    throw new Error(`${header} "${text}" không hợp lệ`)
  }
  return number
}

/** Empty cell = null; anything else must be a whole number. */
const optionalInteger = (header: string) => (text: string) => {
  if (!text) return null
  const number = Number(text)
  if (!Number.isInteger(number)) {
    throw new Error(`${header} "${text}" không phải là số nguyên`)
  }
  return number
}

export const diaDiemSheet: SheetSpec<DiaDiem, DiaDiemInput> = {
  sheetName: "Địa điểm người nước ngoài",
  fileName: "dia-diem-nguoi-nuoc-ngoai",
  schema: diaDiemInputSchema,
  templateInputOnly: true,
  columns: [
    khuPhoSheetColumn<DiaDiem>(),
    // Export only: the server sets the date, so an imported one is ignored.
    { key: "updatedAt", header: "Ngày cập nhật", value: updatedAtLabel },
    textColumn("tenDiaDiem", "Tên địa điểm", { required: true, width: 30 }),
    textColumn("chuDiaDiem", "Chủ địa điểm"),
    {
      key: "namSinh",
      header: "Sinh năm",
      value: (record) => record.namSinh ?? "",
      parse: optionalInteger("Sinh năm"),
    },
    textColumn("soCccd", "Số CCCD", {
      asText: true,
      // Excel drops the leading 0 when the cell was typed as a number.
      parse: (text) => (/^\d{11}$/.test(text) ? `0${text}` : text),
    }),
    textColumn("diaChi", "Địa chỉ", { width: 36 }),
    // The map location: both cells filled, or both empty.
    {
      key: "viDo",
      header: "Vĩ độ",
      value: (record) => record.viDo ?? "",
      parse: optionalCoordinate("Vĩ độ", 90),
    },
    {
      key: "kinhDo",
      header: "Kinh độ",
      value: (record) => record.kinhDo ?? "",
      parse: optionalCoordinate("Kinh độ", 180),
    },
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
  ],
  // The same name at the same address in one neighborhood.
  duplicateKey: (record) =>
    [record.khuPho, record.tenDiaDiem, record.diaChi]
      .map((part) => normalizeText(part ?? ""))
      .join("|"),
}
