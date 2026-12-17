// SERVER ONLY. Photos and map locations are deliberately not in the file.
import {
  khuPhoSheetColumn,
  numberColumn,
  optionColumn,
  textColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { KHU_PHO } from "@/config/khu-pho"
import { sectionColumns, type SectionSheet } from "@/lib/excel/sections"
import { updatedAtLabel } from "@/lib/updated-at"

import {
  GIOI_TINH,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  doiTuongInputSchema,
  type DoiTuong,
  type DoiTuongInput,
} from "./types/doi-tuong-types"

const TIEN_AN_HEADER = "Tiền án, tiền sự (hành vi | nơi xử lý | hình thức)"

export const doiTuongSheet: SheetSpec<DoiTuong, DoiTuongInput> = {
  sheetName: "Đối tượng",
  fileName: "doi-tuong",
  schema: doiTuongInputSchema,
  templateInputOnly: true,
  columns: [
    khuPhoSheetColumn<DoiTuong>(),
    // Export only: the server sets the date, so an imported one is ignored.
    { key: "updatedAt", header: "Ngày cập nhật", value: updatedAtLabel },
    textColumn("hoTen", "Họ và tên", { required: true, width: 26 }),
    textColumn("tenGoiKhac", "Tên gọi khác", { required: true }),
    numberColumn("namSinh", "Năm sinh"),
    optionColumn("gioiTinh", "Giới tính", GIOI_TINH),
    textColumn("soCccd", "Số CCCD", {
      asText: true,
      // Excel drops the leading zeros when the cell was typed as a number.
      parse: (text) =>
        /^\d{10,11}$/.test(text) ? text.padStart(12, "0") : text,
    }),
    textColumn("noiThuongTru", "Nơi thường trú", { width: 36 }),
    textColumn("noiOHienTai", "Nơi ở hiện tại", {
      required: true,
      width: 36,
    }),
    optionColumn("loai", "Loại đối tượng", LOAI_DOI_TUONG),
    optionColumn("tinhTrang", "Tình trạng", TINH_TRANG_DOI_TUONG),
    {
      key: "tienAnTienSu",
      header: TIEN_AN_HEADER,
      width: 50,
      // One entry per line in the cell.
      value: (record) =>
        (record.tienAnTienSu ?? [])
          .map((item) =>
            [item.hanhVi, item.coQuanXuLy, item.hinhThucXuLy].join(" | ")
          )
          .join("\n"),
      parse: (text) =>
        text
          .split("\n")
          .filter((line) => line.trim())
          .map((line) => {
            const [hanhVi = "", coQuanXuLy = "", hinhThucXuLy = ""] =
              line.split("|")
            return { hanhVi, coQuanXuLy, hinhThucXuLy }
          }),
    },
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
  ],
  // Same rule as the form: one person (CCCD) once per type.
  duplicateKey: (record) =>
    record.soCccd ? `${record.soCccd}:${record.loai}` : null,
}

// ---------- one file per sub-section ----------

const column = sectionColumns(doiTuongSheet.columns)

export function doiTuongSectionSheet(
  section: string
): SectionSheet<DoiTuong, DoiTuongInput> | null {
  const type = LOAI_DOI_TUONG.find((option) => option.value === section)
  if (!type) return null

  return {
    section: type.value,
    typeKey: "loai",
    typeOptions: LOAI_DOI_TUONG,
    sheetName: type.label,
    fileName: `doi-tuong-${type.value.replace(/_/g, "-")}`,
    schema: doiTuongInputSchema,
    duplicateKey: doiTuongSheet.duplicateKey,
    // Same order and labels as the form.
    columns: [
      column("khuPho", { sample: KHU_PHO[0].label }),
      column("updatedAt", {}),
      column("hoTen", { sample: "Nguyễn Văn A" }),
      column("tenGoiKhac", { sample: "Tí" }),
      column("namSinh", { sample: "1990" }),
      column("gioiTinh", { sample: "Nam" }),
      column("soCccd", { sample: "070090000001" }),
      column("noiThuongTru", { sample: "12 đường Nguyễn Huệ" }),
      column("noiOHienTai", { sample: "12 đường Nguyễn Huệ" }),
      column("loai", { sample: type.label }),
      column("tinhTrang", { sample: TINH_TRANG_DOI_TUONG[1].label }),
      column("tienAnTienSu", {
        header: "Tiền án, tiền sự",
        note: "Mỗi dòng trong ô là một mục: hành vi | nơi xử lý | hình thức",
        sample: "Trộm cắp | Tòa án khu vực | Phạt tù",
      }),
      column("ghiChu", { sample: "" }),
    ],
  }
}
