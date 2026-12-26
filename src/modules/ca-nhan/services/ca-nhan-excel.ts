// SERVER ONLY — Excel files of the personal records.
import { CAP_BAC_HAM, DIEN_CAP_BAC } from "@/config/cap-bac-ham"
import { DANH_HIEU_THI_DUA, XEP_LOAI_CONG_VIEC } from "@/config/xep-loai-hang-nam"
import { partialDateCellText } from "@/lib/excel/partial-date-column"
import {
  normalizeText,
  optionColumn,
  textColumn,
  type SheetColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { formatDate, labelOf } from "@/lib/format"
import { parseMoney } from "@/lib/money-input"
import { updatedAtLabel } from "@/lib/updated-at"

import { tongTaiSan } from "./ke-khai-compare"
import { ngayDenHan } from "./thang-cap-term"
import {
  bangCapInputSchema,
  LOAI_BANG_CAP,
  type BangCap,
  type BangCapInput,
} from "./types/bang-cap-types"
import {
  congTacInputSchema,
  HIEN_NAY,
  type CongTac,
  type CongTacInput,
} from "./types/cong-tac-types"
import {
  giaDinhInputSchema,
  QUAN_HE,
  TINH_TRANG,
  type GiaDinh,
  type GiaDinhInput,
} from "./types/gia-dinh-types"
import {
  khenThuongInputSchema,
  type KhenThuong,
  type KhenThuongInput,
} from "./types/khen-thuong-types"
import {
  keKhaiInputSchema,
  TRANG_THAI_KE_KHAI,
  type DanhMucInput,
  type KeKhai,
  type KeKhaiInput,
} from "./types/tai-san-types"
import type { TepDinhKem } from "./types/tep-types"
import {
  HINH_THUC_THANG_CAP,
  thangCapInputSchema,
  type ThangCap,
  type ThangCapInput,
} from "./types/thang-cap-types"
import {
  GIOI_TINH,
  thongTinInputSchema,
  type ThongTin,
  type ThongTinInput,
} from "./types/thong-tin-types"
import {
  xepLoaiInputSchema,
  type XepLoai,
  type XepLoaiInput,
} from "./types/xep-loai-types"

/** dd/MM/yyyy as text; the schema of the record turns it into a date. */
const dateColumn = <T>(
  key: keyof T & string,
  header: string,
  extra: Partial<SheetColumn<T>> = {}
): SheetColumn<T> => ({
  key,
  header,
  width: 14,
  asText: true,
  value: (record) => formatDate((record[key] as string | null) ?? undefined),
  readCell: partialDateCellText,
  parse: (text) => text,
  ...extra,
})

/** Digits with leading zeros. */
const digits = { asText: true, width: 18 }

const updatedAt = <T extends { updatedAt?: string }>(): SheetColumn<T> => ({
  key: "updatedAt",
  header: "Ngày cập nhật",
  value: updatedAtLabel,
})

/** Export only: the names of the files. */
const tepColumn = <
  T extends { tepDinhKem?: TepDinhKem[] },
>(): SheetColumn<T> => ({
  key: "tepDinhKem",
  header: "Tệp đính kèm",
  width: 30,
  value: (record) => (record.tepDinhKem ?? []).map((tep) => tep.ten).join("; "),
})

/** Only an exact repeat of these values is a duplicate. */
const keyOf = (...parts: unknown[]) =>
  parts.map((part) => normalizeText(String(part ?? ""))).join("|")

export const thongTinSheet: SheetSpec<ThongTin, ThongTinInput> = {
  sheetName: "Thông tin cá nhân",
  fileName: "thong-tin",
  schema: thongTinInputSchema,
  duplicateKey: () => null,
  columns: [
    textColumn("hoTen", "Họ và tên", { width: 28 }),
    textColumn("tenGoiKhac", "Tên gọi khác"),
    dateColumn("ngaySinh", "Ngày sinh"),
    optionColumn("gioiTinh", "Giới tính", GIOI_TINH),
    textColumn("soCccd", "Số CCCD", digits),
    dateColumn("ngayCap", "Ngày cấp"),
    textColumn("noiCap", "Nơi cấp"),
    textColumn("danToc", "Dân tộc"),
    textColumn("tonGiao", "Tôn giáo"),
    textColumn("queQuan", "Quê quán", { width: 36 }),
    textColumn("noiThuongTru", "Nơi thường trú", { width: 36 }),
    textColumn("noiOHienNay", "Nơi ở hiện nay", { width: 36 }),
    textColumn("soDienThoai", "Số điện thoại", digits),
    textColumn("email", "Email", { width: 28 }),
    textColumn("donVi", "Đơn vị", { width: 28 }),
    textColumn("chucVu", "Chức vụ"),
    textColumn("capBac", "Cấp bậc"),
    textColumn("soHieu", "Số hiệu", digits),
    dateColumn("ngayVaoNganh", "Ngày vào ngành"),
    dateColumn("ngayVaoDoan", "Ngày vào Đoàn"),
    dateColumn("ngayVaoDang", "Ngày vào Đảng"),
    dateColumn("ngayChinhThuc", "Ngày chính thức"),
    textColumn("trinhDoHocVan", "Trình độ học vấn"),
    textColumn("trinhDoLyLuan", "Trình độ lý luận chính trị", { width: 26 }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    updatedAt(),
  ],
}

export const congTacSheet: SheetSpec<CongTac, CongTacInput> = {
  sheetName: "Quá trình công tác",
  fileName: "qua-trinh-cong-tac",
  schema: congTacInputSchema,
  templateInputOnly: true,
  duplicateKey: (r) => keyOf(r.tuNgay, r.donVi, r.chucVu),
  columns: [
    dateColumn("tuNgay", "Từ ngày", { required: true }),
    dateColumn("denNgay", "Đến ngày", {
      required: true,
      value: (r) => (r.hienNay ? HIEN_NAY : formatDate(r.denNgay ?? undefined)),
    }),
    textColumn("donVi", "Đơn vị công tác", { required: true, width: 36 }),
    textColumn("chucVu", "Chức vụ"),
    textColumn("capBac", "Cấp bậc"),
    textColumn("nhiemVu", "Nhiệm vụ được giao", { width: 40 }),
    textColumn("soQuyetDinh", "Số quyết định", digits),
    dateColumn("ngayQuyetDinh", "Ngày quyết định"),
    textColumn("coQuanBanHanh", "Cơ quan ban hành", { width: 28 }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    tepColumn(),
    updatedAt(),
  ],
}

export const xepLoaiSheet: SheetSpec<XepLoai, XepLoaiInput> = {
  sheetName: "Xếp loại hàng năm",
  fileName: "xep-loai-hang-nam",
  schema: xepLoaiInputSchema,
  templateInputOnly: true,
  duplicateKey: (r) => String(r.nam),
  duplicateName: (r) => `xếp loại năm ${r.nam}`,
  columns: [
    { ...textColumn("nam", "Năm", { required: true }), value: (r) => r.nam },
    {
      ...optionColumn<XepLoai>(
        "danhHieu",
        "Danh hiệu thi đua",
        DANH_HIEU_THI_DUA
      ),
      width: 26,
    },
    textColumn("soQuyetDinhDanhHieu", "Số quyết định danh hiệu", {
      ...digits,
      width: 26,
    }),
    dateColumn("ngayQuyetDinhDanhHieu", "Ngày quyết định danh hiệu", {
      width: 28,
    }),
    textColumn("coQuanQuyetDinhDanhHieu", "Cơ quan quyết định danh hiệu", {
      width: 32,
    }),
    {
      ...optionColumn<XepLoai>(
        "xepLoai",
        "Xếp loại công việc",
        XEP_LOAI_CONG_VIEC
      ),
      width: 32,
    },
    textColumn("soQuyetDinhXepLoai", "Số quyết định xếp loại", {
      ...digits,
      width: 26,
    }),
    dateColumn("ngayQuyetDinhXepLoai", "Ngày quyết định xếp loại", {
      width: 28,
    }),
    textColumn("coQuanQuyetDinhXepLoai", "Cơ quan quyết định xếp loại", {
      width: 32,
    }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    tepColumn(),
    updatedAt(),
  ],
}

export const thangCapSheet: SheetSpec<ThangCap, ThangCapInput> = {
  sheetName: "Thăng cấp bậc hàm",
  fileName: "thang-cap-bac-ham",
  schema: thangCapInputSchema,
  templateInputOnly: true,
  duplicateKey: (r) => keyOf(r.soQuyetDinh, r.ngayQuyetDinh, r.capBacMoi),
  columns: [
    { ...optionColumn<ThangCap>("dien", "Diện", DIEN_CAP_BAC), width: 40 },
    {
      ...optionColumn<ThangCap>("hinhThuc", "Hình thức", HINH_THUC_THANG_CAP),
      width: 24,
    },
    optionColumn("capBacCu", "Cấp bậc hàm cũ", CAP_BAC_HAM, {
      required: false,
      emptyValue: "",
    }),
    optionColumn("capBacMoi", "Cấp bậc hàm mới", CAP_BAC_HAM),
    textColumn("soQuyetDinh", "Số quyết định", { ...digits, required: true }),
    dateColumn("ngayQuyetDinh", "Ngày quyết định", { required: true }),
    textColumn("nguoiKy", "Người/cơ quan ký quyết định", { width: 30 }),
    dateColumn("ngayHuong", "Ngày hưởng cấp bậc hàm", {
      required: true,
      width: 24,
    }),
    textColumn("chucVu", "Chức vụ"),
    textColumn("donVi", "Đơn vị", { width: 28 }),
    textColumn("lyDo", "Thành tích/lý do", { width: 40 }),
    dateColumn("ngayDenHanTuNhap", "Ngày đến hạn tự nhập", { width: 22 }),
    textColumn("lyDoTuNhap", "Lý do tự nhập ngày đến hạn", { width: 30 }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    {
      key: "ngayDenHan",
      header: "Ngày dự kiến đến hạn",
      width: 22,
      asText: true,
      value: (r) => formatDate(ngayDenHan(r) ?? undefined),
    },
    tepColumn(),
    updatedAt(),
  ],
}

export const bangCapSheet: SheetSpec<BangCap, BangCapInput> = {
  sheetName: "Bằng cấp",
  fileName: "bang-cap",
  schema: bangCapInputSchema,
  templateInputOnly: true,
  duplicateKey: (r) => keyOf(r.loai, r.ten, r.soHieu, r.ngayCap),
  columns: [
    optionColumn("loai", "Loại", LOAI_BANG_CAP),
    textColumn("ten", "Tên bằng cấp", { required: true, width: 32 }),
    textColumn("chuyenNganh", "Chuyên ngành", { width: 28 }),
    textColumn("coSoDaoTao", "Cơ sở đào tạo", { width: 32 }),
    textColumn("hinhThucDaoTao", "Hình thức đào tạo"),
    textColumn("trinhDo", "Trình độ"),
    textColumn("xepLoai", "Xếp loại"),
    textColumn("thoiGianDaoTao", "Thời gian đào tạo", { asText: true }),
    dateColumn("ngayCap", "Ngày cấp"),
    textColumn("soHieu", "Số hiệu", digits),
    dateColumn("ngayHetHan", "Ngày hết hạn"),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    tepColumn(),
    updatedAt(),
  ],
}

export const khenThuongSheet: SheetSpec<KhenThuong, KhenThuongInput> = {
  sheetName: "Hình thức khen thưởng",
  fileName: "khen-thuong",
  schema: khenThuongInputSchema,
  templateInputOnly: true,
  duplicateKey: (r) =>
    keyOf(r.nam, r.hinhThuc, r.danhHieu, r.soQuyetDinh, r.noiDung),
  columns: [
    { ...textColumn("nam", "Năm", { required: true }), value: (r) => r.nam },
    textColumn("hinhThuc", "Hình thức khen thưởng", {
      required: true,
      width: 28,
    }),
    textColumn("danhHieu", "Danh hiệu", { width: 28 }),
    textColumn("noiDung", "Nội dung thành tích", { width: 40 }),
    textColumn("capKhenThuong", "Cấp khen thưởng"),
    textColumn("soQuyetDinh", "Số quyết định", digits),
    dateColumn("ngayQuyetDinh", "Ngày quyết định"),
    textColumn("coQuanBanHanh", "Cơ quan ban hành", { width: 28 }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    tepColumn(),
    updatedAt(),
  ],
}

export const giaDinhSheet: SheetSpec<GiaDinh, GiaDinhInput> = {
  sheetName: "Thông tin gia đình",
  fileName: "gia-dinh",
  schema: giaDinhInputSchema,
  templateInputOnly: true,
  duplicateKey: (r) => keyOf(r.quanHe, r.hoTen, r.ngaySinh),
  columns: [
    optionColumn("quanHe", "Quan hệ", QUAN_HE),
    textColumn("hoTen", "Họ và tên", { required: true, width: 28 }),
    dateColumn("ngaySinh", "Ngày sinh"),
    textColumn("soCccd", "Số CCCD", digits),
    textColumn("ngheNghiep", "Nghề nghiệp"),
    textColumn("noiCongTac", "Nơi công tác", { width: 32 }),
    textColumn("noiOHienNay", "Nơi ở hiện nay", { width: 36 }),
    textColumn("soDienThoai", "Số điện thoại", digits),
    optionColumn("tinhTrang", "Tình trạng", TINH_TRANG),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    updatedAt(),
  ],
}

const MONEY_FORMAT = "#,##0"
/** One asset per line of the cell, its values separated by "|". */
const TAI_SAN_HEADER =
  "Tài sản (Nhóm | Mô tả | Người đứng tên | Giá trị | Giấy tờ | Ghi chú)"

export function keKhaiSheet(
  danhMuc: DanhMucInput
): SheetSpec<KeKhai, KeKhaiInput> {
  const nhomOf = (text: string) =>
    danhMuc.nhomTaiSan.find(
      (nhom) => normalizeText(nhom.label) === normalizeText(text)
    )?.value
  const cell = (text: string) => text.replace(/\s*[|\r\n]+\s*/g, " / ")

  return {
    sheetName: "Kê khai tài sản",
    fileName: "ke-khai-tai-san",
    schema: keKhaiInputSchema,
    templateInputOnly: true,
    duplicateKey: (r) => String(r.nam),
    columns: [
      {
        ...textColumn("nam", "Năm kê khai", { required: true }),
        value: (r) => r.nam,
      },
      {
        ...optionColumn("loaiKeKhai", "Loại kê khai", danhMuc.loaiKeKhai),
        width: 28,
        // The user's own labels may not fit an Excel dropdown.
        options: undefined,
      },
      dateColumn("ngayKeKhai", "Ngày kê khai"),
      optionColumn("trangThai", "Trạng thái", TRANG_THAI_KE_KHAI),
      dateColumn("ngayNop", "Ngày nộp"),
      textColumn("noiNhan", "Nơi nhận", { width: 28 }),
      {
        key: "taiSan",
        header: TAI_SAN_HEADER,
        width: 90,
        value: (record) =>
          (record.taiSan ?? [])
            .map((item) =>
              [
                labelOf(danhMuc.nhomTaiSan, item.nhom),
                cell(item.moTa),
                cell(item.nguoiDungTen),
                item.giaTri === null ? "" : String(item.giaTri),
                cell(item.giayTo),
                cell(item.ghiChu),
              ].join(" | ")
            )
            .join("\n"),
        parse: (text) =>
          text
            .split(/[\r\n]+/)
            .filter((line) => line.trim())
            .map((line, index) => {
              const [nhomText = "", moTa = "", nguoiDungTen, giaTri = "", giayTo, ghiChu] =
                line.split("|").map((part) => part.trim())
              const nhom = nhomOf(nhomText)
              if (!nhom) {
                throw new Error(
                  `Tài sản ${index + 1}: nhóm "${nhomText}" không có trong danh mục`
                )
              }
              return { nhom, moTa, nguoiDungTen, giaTri, giayTo, ghiChu }
            }),
      },
      {
        key: "tongTaiSan",
        header: "Tổng giá trị tài sản (đồng)",
        width: 24,
        numFmt: MONEY_FORMAT,
        value: tongTaiSan,
      },
      {
        key: "tongThuNhap",
        header: "Tổng thu nhập trong năm (đồng)",
        width: 26,
        numFmt: MONEY_FORMAT,
        value: (r) => r.tongThuNhap ?? "",
        parse: (text) => (text ? (parseMoney(text) ?? text) : null),
      },
      textColumn("bienDong", "Biến động tài sản", { width: 40 }),
      textColumn("giaiTrinh", "Giải trình nguồn gốc", { width: 40 }),
      tepColumn(),
      updatedAt(),
    ],
  }
}
