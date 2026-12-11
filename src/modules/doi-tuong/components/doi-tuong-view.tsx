"use client"

import type { ColumnFiltersState } from "@tanstack/react-table"

import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"

import { doiTuongService } from "../services/doi-tuong-services"
import {
  GIOI_TINH,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  doiTuongInputSchema,
  type DoiTuong,
} from "../services/types/doi-tuong-types"
import { doiTuongColumns } from "./columns"

const fields: FormField[] = [
  { name: "hoTen", label: "Họ và tên", type: "text", required: true },
  { name: "namSinh", label: "Năm sinh", type: "number", required: true },
  {
    name: "gioiTinh",
    label: "Giới tính",
    type: "select",
    options: GIOI_TINH,
    required: true,
  },
  { name: "soCccd", label: "Số CCCD", type: "text", required: true },
  {
    name: "diaChi",
    label: "Địa chỉ",
    type: "text",
    required: true,
    wide: true,
  },
  { name: "toDanPho", label: "Tổ dân phố", type: "number", required: true },
  {
    name: "ngayBatDau",
    label: "Ngày bắt đầu quản lý",
    type: "date",
    required: true,
  },
  {
    name: "loai",
    label: "Loại đối tượng",
    type: "select",
    options: LOAI_DOI_TUONG,
    required: true,
  },
  {
    name: "tinhTrang",
    label: "Tình trạng",
    type: "select",
    options: TINH_TRANG_DOI_TUONG,
    required: true,
  },
  { name: "ghiChu", label: "Ghi chú", type: "textarea", wide: true },
]

const filters = () => [
  {
    columnId: "loai",
    allLabel: "Tất cả loại đối tượng",
    options: LOAI_DOI_TUONG,
  },
  {
    columnId: "tinhTrang",
    allLabel: "Tất cả tình trạng",
    options: TINH_TRANG_DOI_TUONG,
  },
]

const toRows = (records: DoiTuong[]) => records

export function DoiTuongView({
  initialFilters,
}: {
  initialFilters: ColumnFiltersState
}) {
  return (
    <RecordPage
      title="Đối tượng"
      description="Danh sách đối tượng được quản lý trên địa bàn. Dữ liệu nhạy cảm, không chia sẻ ra ngoài."
      noun="đối tượng"
      service={doiTuongService}
      schema={doiTuongInputSchema}
      fields={fields}
      defaultValues={{ tinhTrang: "dang_quan_ly" }}
      columns={doiTuongColumns}
      toRows={toRows}
      filters={filters}
      search={{ columnId: "hoTen", placeholder: "Tìm theo họ tên" }}
      initialFilters={initialFilters}
      adminOnlyWrite
      recordLabel={(record) => record.hoTen}
    />
  )
}
