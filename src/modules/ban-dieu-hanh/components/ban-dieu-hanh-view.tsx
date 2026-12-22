"use client"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField, FormValues } from "@/components/records/record-form-dialog"
import { updatedAtField } from "@/components/records/updated-at"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_MAX_COUNT,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"

import { banDieuHanhService } from "../services/ban-dieu-hanh-services"
import {
  CHUC_DANH_ANCS,
  CHUC_VU,
  banDieuHanhInputSchema,
  sortBanDieuHanh,
  type BanDieuHanh,
} from "../services/types/ban-dieu-hanh-types"
import { SEARCH_COLUMN, banDieuHanhColumns } from "./columns"

// "Chức danh ANCS" applies only to ANCS members; otherwise it is hidden and cleared.
const isAncs = (values: FormValues) => values.chucVu === "ancs"

const fields: FormField[] = [
  { ...khuPhoField, wide: true },
  { ...updatedAtField, wide: true },
  { name: "hoTen", label: "Họ tên", type: "text", required: true, wide: true },
  {
    name: "namSinh",
    label: "Sinh năm",
    type: "number",
    nullWhenEmpty: true,
    placeholder: "VD: 1975",
  },
  {
    name: "soDienThoai",
    label: "Số điện thoại",
    type: "text",
    digitsOnly: true,
    maxLength: 10,
  },
  { name: "noiThuongTru", label: "Nơi thường trú", type: "text", wide: true },
  {
    name: "soCccd",
    label: "Số CCCD",
    type: "text",
    digitsOnly: true,
    maxLength: 12,
    restricted: true,
    wide: true,
  },
  {
    name: "chucVu",
    label: "Chức vụ",
    type: "select",
    options: CHUC_VU,
    required: true,
    placeholder: "Chọn chức vụ",
  },
  {
    name: "chucDanhAncs",
    label: "Chức danh ANCS",
    type: "select",
    options: CHUC_DANH_ANCS,
    required: true,
    placeholder: "Chọn chức danh",
    visibleWhen: isAncs,
    hideInView: true,
  },
  { name: "ghiChu", label: "Ghi chú", type: "textarea", wide: true },
  {
    name: "hinhAnh",
    label: "Hình ảnh đính kèm",
    type: "images",
    restricted: true,
    wide: true,
    imageUrl: (record, imageId) =>
      `/api/ban-dieu-hanh/${record.id}/hinh-anh/${imageId}`,
    maxBytes: HINH_ANH_MAX_BYTES,
    maxCount: HINH_ANH_MAX_COUNT,
    typeError: HINH_ANH_TYPE_ERROR,
    sizeError: HINH_ANH_SIZE_ERROR,
  },
]

const filters = () => [
  khuPhoFilter,
  {
    columnId: "chucVu",
    allLabel: "Tất cả chức vụ",
    options: CHUC_VU,
    multiple: { noun: "chức vụ", maxNames: 1 },
  },
]

// Whole dataset sorted before filtering and pagination; reruns after every
// add, edit, delete and Excel import because the page reloads the records.
const toRows = sortBanDieuHanh<BanDieuHanh>

const view = { columnId: "hoTen", title: "Thông tin thành viên" }
const search = {
  columnId: SEARCH_COLUMN,
  placeholder: "Tìm theo họ tên, số CCCD, số điện thoại",
}
const initialVisibility = {
  [SEARCH_COLUMN]: false,
  updatedAt: false,
  ghiChu: false,
}

export function BanDieuHanhView() {
  return (
    <RecordPage
      title="BĐH Khu phố"
      description="Danh sách ban điều hành các khu phố trên địa bàn phường. Số CCCD và hình ảnh chỉ quản trị viên được xem."
      noun="thành viên"
      service={banDieuHanhService}
      excelUrl="/api/ban-dieu-hanh"
      schema={banDieuHanhInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={banDieuHanhColumns}
      toRows={toRows}
      filters={filters}
      search={search}
      persistKey="table-ban-dieu-hanh"
      initialVisibility={initialVisibility}
      adminOnlyWrite
      view={view}
      recordLabel={(record) => record.hoTen}
    />
  )
}
