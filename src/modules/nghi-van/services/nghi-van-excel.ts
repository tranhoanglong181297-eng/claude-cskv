// SERVER ONLY. Text fields only: photos are exported as a count.
import {
  khuPhoSheetColumn,
  normalizeText,
  optionColumn,
  textColumn,
  type SheetSpec,
} from "@/lib/excel/sheet"
import { formatDateTime } from "@/lib/format"

import {
  LOAI_NGHI_VAN,
  nghiVanInputSchema,
  type NghiVan,
  type NghiVanInput,
} from "./types/nghi-van-types"

export const nghiVanSheet: SheetSpec<NghiVan, NghiVanInput> = {
  sheetName: "Người, tụ điểm nghi vấn",
  fileName: "nghi-van",
  schema: nghiVanInputSchema,
  templateInputOnly: true,
  columns: [
    khuPhoSheetColumn<NghiVan>(),
    optionColumn("loai", "Loại", LOAI_NGHI_VAN),
    textColumn("ten", "Tên người / Tụ điểm", { required: true, width: 30 }),
    textColumn("thongTin", "Thông tin nghi vấn", {
      required: true,
      width: 60,
    }),
    {
      key: "lienQuan",
      header: "Đối tượng liên quan",
      width: 40,
      value: (record) =>
        (record.lienQuan ?? []).map((item) => item.ten).join("; "),
      // Names only: a name cannot identify one subject for certain, so linking
      // is done in the form.
      parse: (text) =>
        text
          .split(/[;\r\n]+/)
          .map((ten) => ten.trim())
          .filter(Boolean)
          .map((ten) => ({ doiTuongId: "", ten })),
    },
    textColumn("diaChi", "Địa chỉ", { width: 36 }),
    textColumn("ghiChu", "Ghi chú", { width: 30 }),
    // Export only (no `parse`).
    {
      key: "soHinhAnh",
      header: "Số hình ảnh",
      width: 14,
      value: (record) => record.hinhAnh?.length ?? 0,
    },
    { key: "nguoiTao", header: "Người tạo", value: (r) => r.nguoiTao ?? "" },
    {
      key: "createdAt",
      header: "Ngày tạo",
      value: (r) => formatDateTime(r.createdAt),
    },
    {
      key: "nguoiCapNhat",
      header: "Người cập nhật",
      value: (r) => r.nguoiCapNhat ?? "",
    },
    {
      key: "updatedAt",
      header: "Ngày cập nhật",
      value: (r) => formatDateTime(r.updatedAt),
    },
  ],
  // Only an exact repeat is a duplicate.
  duplicateKey: (record) =>
    [record.loai, record.khuPho, record.ten, record.thongTin]
      .map((part) => normalizeText(part))
      .join("|"),
}
