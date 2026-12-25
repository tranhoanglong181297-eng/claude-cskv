// SERVER ONLY. Photos and map locations are deliberately not in the file.
import {
  khuPhoSheetColumn,
  normalizeText,
  optionColumn,
  textColumn,
  withGroups,
  type CombinedColumns,
  type SheetColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { KHU_PHO } from "@/config/khu-pho"
import { partialDateColumn } from "@/lib/excel/partial-date-column"
import { sectionColumns, type SectionSheet } from "@/lib/excel/sections"
import { formatDate, labelOf } from "@/lib/format"
import { formatPhone, phoneEntriesOf } from "@/lib/phone"
import { updatedAtLabel } from "@/lib/updated-at"

import {
  DIEN_QUAN_LY,
  GIOI_TINH,
  HIEN_TRANG_CU_TRU,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  criminalHistory,
  doiTuongInputSchema,
  hasLoai,
  toDienQuanLyList,
  type DienQuanLyEntry,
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

/** Community-sentence columns are exported when the types include it. */
const sentenceOnly =
  (read: (record: DoiTuong) => string) => (record: DoiTuong) =>
    hasLoai(record, "thi_hanh_an_cong_dong") ? read(record) : ""

// ---------- "Diện quản lý": several values, one per line of the cell ----------

const DIEN_QUAN_LY_HEADER = "Diện quản lý"
const DIEN_QUAN_LY_NOTE =
  "Nhiều diện quản lý: mỗi dòng trong ô là một diện. Các cột Từ ngày, Đến ngày, Số quyết định ghi theo đúng thứ tự dòng (dòng không có thì ghi dấu -). Tệp cũ chỉ một diện vẫn nhập được"
const EMPTY_LINE = "-"

/** The categories exported for a record ("Ma túy" subjects only). */
const managementOf = (record: DoiTuong): DienQuanLyEntry[] =>
  hasLoai(record, "ma_tuy") ? toDienQuanLyList(record) : []

/** One line per category; "-" keeps the empty ones in place. */
function linesOf(
  record: DoiTuong,
  read: (entry: DienQuanLyEntry) => string
): string {
  const lines = managementOf(record).map(read)
  return lines.some(Boolean)
    ? lines.map((line) => line || EMPTY_LINE).join("\n")
    : ""
}

/** The lines of a cell; "-" is an empty line. */
const cellLines = (text: string) =>
  text.split(/\r?\n/).map((line) => {
    const trimmed = line.trim()
    return trimmed === EMPTY_LINE ? "" : trimmed
  })

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/

/** The four columns of "Diện quản lý" as the list the form saves. */
const dienQuanLyCombined: CombinedColumns = {
  key: "dienQuanLy",
  keys: ["dienQuanLy", "dienQuanLyTuNgay", "dienQuanLyDenNgay", "soQuyetDinh"],
  build: (cells) => {
    const names = cells.dienQuanLy
      .split(/[\r\n;,]+/)
      .map((part) => part.trim())
      .filter(Boolean)
    const read = (key: string) => {
      const lines = cellLines(cells[key] ?? "")
      while (lines.length > 0 && !lines[lines.length - 1]) lines.pop()
      if (lines.length > Math.max(names.length, 1)) {
        throw new Error(
          `${DIEN_QUAN_LY_HEADER}: cột "${key === "soQuyetDinh" ? "Số quyết định" : "Từ ngày/Đến ngày"}" có nhiều dòng hơn số diện quản lý`
        )
      }
      return lines
    }
    const from = read("dienQuanLyTuNgay")
    const to = read("dienQuanLyDenNgay")
    const decision = read("soQuyetDinh")
    if (names.length === 0) {
      throw new Error(
        `${DIEN_QUAN_LY_HEADER}: thiếu diện quản lý (chỉ nhận: ${DIEN_QUAN_LY.map((o) => o.label).join(", ")})`
      )
    }
    return names.map((name, index) => {
      const wanted = normalizeText(name)
      const option = DIEN_QUAN_LY.find(
        (o) => normalizeText(o.label) === wanted || o.value === wanted
      )
      if (!option) {
        throw new Error(
          `${DIEN_QUAN_LY_HEADER} "${name}" không hợp lệ (chỉ nhận: ${DIEN_QUAN_LY.map((o) => o.label).join(", ")}; nhiều diện ngăn cách bằng dòng mới)`
        )
      }
      const date = (raw: string | undefined, title: string) => {
        const value = parseDate(raw ?? "")
        if (value && !DATE_FORMAT.test(value)) {
          throw new Error(
            `${option.label}: ${title} "${raw}" không hợp lệ (nhập ngày/tháng/năm)`
          )
        }
        return value
      }
      return {
        dienQuanLy: option.value,
        tuNgay: date(from[index], "Từ ngày"),
        denNgay: date(to[index], "Đến ngày"),
        soQuyetDinh: decision[index] ?? "",
      }
    })
  },
}

const dienQuanLyColumns: SheetColumn<DoiTuong>[] = [
  {
    key: "dienQuanLy",
    header: DIEN_QUAN_LY_HEADER,
    width: 28,
    options: DIEN_QUAN_LY,
    value: (record) =>
      managementOf(record)
        .map((entry) => labelOf(DIEN_QUAN_LY, entry.dienQuanLy))
        .join("\n"),
    parse: (text) => text,
  },
  {
    key: "dienQuanLyTuNgay",
    header: "Từ ngày (ngày/tháng/năm)",
    asText: true,
    width: 22,
    value: (record) => linesOf(record, (entry) => formatDate(entry.tuNgay ?? "")),
    parse: (text) => text,
  },
  {
    key: "dienQuanLyDenNgay",
    header: "Đến ngày (ngày/tháng/năm)",
    asText: true,
    width: 22,
    value: (record) => linesOf(record, (entry) => formatDate(entry.denNgay ?? "")),
    parse: (text) => text,
  },
  {
    key: "soQuyetDinh",
    header: "Số quyết định",
    width: 22,
    value: (record) => linesOf(record, (entry) => entry.soQuyetDinh ?? ""),
    parse: (text) => text,
  },
]

// ---------- "Số điện thoại": "0912345678 (bản thân); 0987654321 (mẹ)" ----------

const SO_DIEN_THOAI_HEADER = "Số điện thoại"
const SO_DIEN_THOAI_NOTE =
  "Nhiều số ngăn cách bằng dấu chấm phẩy (;) hoặc xuống dòng. Ghi chú đặt trong ngoặc sau số, ví dụ: 0912345678 (bản thân); 0987654321 (mẹ). Tệp không có cột này thì số điện thoại đã lưu được giữ nguyên"
const SO_DIEN_THOAI_SAMPLE = "0912345678 (bản thân); 0987654321 (mẹ)"

/** One part of the cell: "0912345678 (bản thân)"; the note is optional. */
const PHONE_PART = /^([^()]*?)\s*(?:\(([\s\S]*)\))?$/

const soDienThoaiColumn: SheetColumn<DoiTuong> = {
  key: "soDienThoai",
  header: SO_DIEN_THOAI_HEADER,
  width: 40,
  // Text, so Excel keeps the leading 0.
  asText: true,
  value: (record) => phoneEntriesOf(record).map(formatPhone).join("; "),
  parse: (text) =>
    text
      .split(/[;\r\n]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const match = PHONE_PART.exec(part)
        if (!match) {
          throw new Error(
            `${SO_DIEN_THOAI_HEADER}: "${part}" sai dạng (đúng dạng: 0912345678 (bản thân))`
          )
        }
        const raw = match[1].trim()
        // Excel drops the leading zero when the cell was typed as a number.
        return {
          so: /^\d{9}$/.test(raw) ? `0${raw}` : raw,
          ghiChu: (match[2] ?? "").trim(),
        }
      }),
}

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
  combined: dienQuanLyCombined,
  columns: withGroups<DoiTuong>([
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
    soDienThoaiColumn,
    loaiColumn,
    optionColumn("tinhTrang", "Tình trạng", TINH_TRANG_DOI_TUONG),
    optionColumn("hienTrangCuTru", "Hiện trạng cư trú", HIEN_TRANG_CU_TRU),
    ...dienQuanLyColumns,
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
  ], {
    "Thông tin chung": ["khuPho", "updatedAt", "loai", "tinhTrang", "ghiChu"],
    "Nhân thân": [
      "hoTen",
      "tenGoiKhac",
      "namSinh",
      "gioiTinh",
      "soCccd",
      "noiThuongTru",
      "noiOHienTai",
      "soDienThoai",
      "hienTrangCuTru",
    ],
    "Diện quản lý": dienQuanLyCombined.keys,
    "Thi hành án cộng đồng": [
      "thadToiDanh",
      "thadHinhPhat",
      "thadTand",
      "thadSoBanAn",
      "thadTuNgay",
      "thadDenNgay",
    ],
    "Tiền án, tiền sự": ["tienAnTienSu"],
  }),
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
    combined: type.value === "ma_tuy" ? dienQuanLyCombined : undefined,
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
      column("soDienThoai", {
        note: SO_DIEN_THOAI_NOTE,
        sample: SO_DIEN_THOAI_SAMPLE,
      }),
      column("loai", {
        note: "Nhiều loại ngăn cách bằng dấu phẩy",
        sample: type.label,
      }),
      column("tinhTrang", { sample: TINH_TRANG_DOI_TUONG[1].label }),
      column("hienTrangCuTru", {
        // New subjects need a value; an empty cell keeps an existing one.
        required: false,
        requiredOnCreate: { standIn: HIEN_TRANG_CU_TRU[0].value },
        note: "Bắt buộc với đối tượng mới: Có mặt hoặc Không có mặt địa phương. Để trống khi cập nhật thì giữ nguyên giá trị đã lưu",
        sample: HIEN_TRANG_CU_TRU[0].label,
      }),
      ...(type.value === "ma_tuy"
        ? [
            column("dienQuanLy", {
              note: DIEN_QUAN_LY_NOTE,
              sample: DIEN_QUAN_LY[1].label,
            }),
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
