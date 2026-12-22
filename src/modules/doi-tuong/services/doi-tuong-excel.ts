// SERVER ONLY. Photos and map locations are deliberately not in the file.
import {
  khuPhoSheetColumn,
  normalizeText,
  optionColumn,
  textColumn,
  type SheetColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { KHU_PHO } from "@/config/khu-pho"
import { partialDateColumn } from "@/lib/excel/partial-date-column"
import { sectionColumns, type SectionSheet } from "@/lib/excel/sections"
import { formatDate } from "@/lib/format"
import { updatedAtLabel } from "@/lib/updated-at"

import {
  DIEN_QUAN_LY,
  GIOI_TINH,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  criminalHistory,
  doiTuongInputSchema,
  hasLoai,
  type DoiTuong,
  type DoiTuongInput,
} from "./types/doi-tuong-types"

const NAM_SINH_HEADER = "Ngày, tháng, năm sinh"

const TIEN_AN_HEADER = "Tiền án, tiền sự (hành vi | nơi xử lý | hình thức)"

/** 5/3/2025 -> 2025-03-05; date cells already arrive as yyyy-mm-dd. */
const parseDate = (text: string) =>
  text.replace(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
    (_, day: string, month: string, year: string) =>
      `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
  )

/** Management columns are exported when the types include "Ma túy". */
const drugsOnly =
  (read: (record: DoiTuong) => string) => (record: DoiTuong) =>
    hasLoai(record, "ma_tuy") ? read(record) : ""

/** Community-sentence columns are exported when the types include it. */
const sentenceOnly =
  (read: (record: DoiTuong) => string) => (record: DoiTuong) =>
    hasLoai(record, "thi_hanh_an_cong_dong") ? read(record) : ""

const LOAI_HEADER = "Loại đối tượng"

/** "Ma túy, Hình sự" <-> ["ma_tuy", "hinh_su"]. */
const loaiColumn: SheetColumn<DoiTuong> = {
  key: "loai",
  header: LOAI_HEADER,
  width: 32,
  required: true,
  value: (record) =>
    record.loai
      .map((value) => LOAI_DOI_TUONG.find((o) => o.value === value)?.label)
      .join(", "),
  parse: (text) => {
    const found = new Set<string>()
    for (const part of text.split(/[,;]/).map((p) => p.trim()).filter(Boolean)) {
      const wanted = normalizeText(part)
      const type = LOAI_DOI_TUONG.find(
        (o) => normalizeText(o.label) === wanted || o.value === wanted
      )
      if (!type) {
        throw new Error(
          `${LOAI_HEADER}: "${part}" không hợp lệ (chỉ nhận: ${LOAI_DOI_TUONG.map((o) => o.label).join(", ")}; nhiều loại ngăn cách bằng dấu phẩy)`
        )
      }
      found.add(type.value)
    }
    return LOAI_DOI_TUONG.map((o) => o.value).filter((v) => found.has(v))
  },
}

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
    textColumn("tenGoiKhac", "Tên gọi khác"),
    partialDateColumn("namSinh", NAM_SINH_HEADER),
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
    loaiColumn,
    optionColumn("tinhTrang", "Tình trạng", TINH_TRANG_DOI_TUONG),
    {
      ...optionColumn<DoiTuong>("dienQuanLy", "Diện quản lý", DIEN_QUAN_LY, {
        emptyValue: "",
        required: false,
      }),
      value: drugsOnly(
        (record) =>
          DIEN_QUAN_LY.find((option) => option.value === record.dienQuanLy)
            ?.label ?? ""
      ),
    },
    textColumn("dienQuanLyTuNgay", "Từ ngày (ngày/tháng/năm)", {
      asText: true,
      width: 22,
      value: drugsOnly((record) => formatDate(record.dienQuanLyTuNgay ?? "")),
      parse: parseDate,
    }),
    textColumn("dienQuanLyDenNgay", "Đến ngày (ngày/tháng/năm)", {
      asText: true,
      width: 22,
      value: drugsOnly((record) => formatDate(record.dienQuanLyDenNgay ?? "")),
      parse: parseDate,
    }),
    textColumn("soQuyetDinh", "Số quyết định", {
      width: 22,
      value: drugsOnly((record) => record.soQuyetDinh ?? ""),
    }),
    textColumn("thadToiDanh", "Thi hành án: Tội danh", {
      width: 30,
      value: sentenceOnly((record) => record.thadToiDanh ?? ""),
    }),
    textColumn("thadHinhPhat", "Thi hành án: Hình phạt", {
      width: 30,
      value: sentenceOnly((record) => record.thadHinhPhat ?? ""),
    }),
    textColumn("thadTand", "Thi hành án: TAND xử", {
      width: 26,
      value: sentenceOnly((record) => record.thadTand ?? ""),
    }),
    textColumn("thadSoBanAn", "Thi hành án: Số bản án/quyết định", {
      width: 26,
      value: sentenceOnly((record) => record.thadSoBanAn ?? ""),
    }),
    textColumn("thadTuNgay", "Thi hành án: Từ ngày (ngày/tháng/năm)", {
      asText: true,
      width: 24,
      value: sentenceOnly((record) => formatDate(record.thadTuNgay ?? "")),
      parse: parseDate,
    }),
    textColumn("thadDenNgay", "Thi hành án: Đến ngày (ngày/tháng/năm)", {
      asText: true,
      width: 24,
      value: sentenceOnly((record) => formatDate(record.thadDenNgay ?? "")),
      parse: parseDate,
    }),
    {
      key: "tienAnTienSu",
      header: TIEN_AN_HEADER,
      width: 50,
      // One entry per line in the cell.
      // "Diện quản lý đã kết thúc" entries are not criminal history.
      value: (record) =>
        criminalHistory(record.tienAnTienSu)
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
  // Same rule as the form: one person (CCCD) once per set of types.
  duplicateKey: (record) =>
    record.soCccd ? `${record.soCccd}:${[...record.loai].sort().join("+")}` : null,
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
    multipleTypes: true,
    typeOptions: LOAI_DOI_TUONG,
    sheetName: type.label,
    fileName: `doi-tuong-${type.value.replace(/_/g, "-")}`,
    schema: doiTuongInputSchema,
    // One person (CCCD) once per type, so a subject of two types may also
    // appear in the file of each.
    duplicateKey: (record) =>
      record.soCccd ? `${record.soCccd}:${type.value}` : null,
    // Same order and labels as the form.
    columns: [
      column("khuPho", { sample: KHU_PHO[0].label }),
      column("updatedAt", {}),
      column("hoTen", { sample: "Nguyễn Văn A" }),
      column("tenGoiKhac", { sample: "Tí" }),
      column("namSinh", {
        sample: "12/05/1990",
        note: "Nhập một trong ba dạng: yyyy (1990), mm/yyyy (05/1990) hoặc dd/mm/yyyy (12/05/1990)",
      }),
      column("gioiTinh", { sample: "Nam" }),
      column("soCccd", { sample: "070090000001" }),
      column("noiThuongTru", { sample: "12 đường Nguyễn Huệ" }),
      column("noiOHienTai", { sample: "12 đường Nguyễn Huệ" }),
      column("loai", {
        note: "Nhiều loại ngăn cách bằng dấu phẩy",
        sample: type.label,
      }),
      column("tinhTrang", { sample: TINH_TRANG_DOI_TUONG[1].label }),
      ...(type.value === "ma_tuy"
        ? [
            column("dienQuanLy", { sample: DIEN_QUAN_LY[1].label }),
            column("dienQuanLyTuNgay", {
              header: "Từ ngày",
              sample: "15/03/2025",
            }),
            column("dienQuanLyDenNgay", {
              header: "Đến ngày",
              sample: "15/03/2026",
            }),
            column("soQuyetDinh", { sample: "" }),
          ]
        : []),
      ...(type.value === "thi_hanh_an_cong_dong"
        ? [
            column("thadToiDanh", { header: "Tội danh", sample: "Trộm cắp tài sản" }),
            column("thadHinhPhat", {
              header: "Hình phạt",
              sample: "Cải tạo không giam giữ 18 tháng",
            }),
            column("thadTand", { header: "TAND xử", sample: "TAND khu vực" }),
            column("thadSoBanAn", {
              header: "Số bản án/quyết định",
              sample: "12/2025/HS-ST",
            }),
            column("thadTuNgay", { header: "Từ ngày", sample: "15/03/2025" }),
            column("thadDenNgay", { header: "Đến ngày", sample: "15/09/2026" }),
          ]
        : []),
      column("tienAnTienSu", {
        header: "Tiền án, tiền sự",
        note: "Mỗi dòng trong ô là một mục: hành vi | nơi xử lý | hình thức",
        sample: "Trộm cắp | Tòa án khu vực | Phạt tù",
      }),
      column("ghiChu", { sample: "" }),
    ],
  }
}
