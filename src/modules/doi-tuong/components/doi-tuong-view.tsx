"use client"

import type { ColumnFiltersState } from "@tanstack/react-table"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"
import { updatedAtField } from "@/components/records/updated-at"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"
import { doiTuongType, typeOptions } from "@/lib/record-types"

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
  { ...khuPhoField, wide: true },
  { ...updatedAtField, wide: true },
  {
    name: "hoTen",
    label: "Họ và tên",
    type: "text",
    required: true,
    header: true,
  },
  {
    name: "tenGoiKhac",
    label: "Tên gọi khác",
    type: "text",
    required: true,
    header: true,
  },
  { name: "namSinh", label: "Năm sinh", type: "number", required: true },
  {
    name: "gioiTinh",
    label: "Giới tính",
    type: "select",
    options: GIOI_TINH,
    required: true,
  },
  { name: "soCccd", label: "Số CCCD", type: "text" },
  { name: "noiThuongTru", label: "Nơi thường trú", type: "text", wide: true },
  {
    name: "noiOHienTai",
    label: "Nơi ở hiện tại",
    type: "text",
    required: true,
    wide: true,
  },
  {
    name: "viTri",
    label: "Vị trí nơi ở hiện tại trên bản đồ",
    type: "location",
    restricted: true,
    latName: "viDo",
    lngName: "kinhDo",
    wide: true,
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
  {
    name: "tienAnTienSu",
    label: "Tiền án, tiền sự",
    type: "list",
    itemFields: [
      { name: "hanhVi", label: "Hành vi" },
      { name: "coQuanXuLy", label: "Tòa/Công an xử lý" },
      { name: "hinhThucXuLy", label: "Hình thức xử lý" },
    ],
    wide: true,
  },
  {
    name: "hinhAnh",
    label: "Hình ảnh",
    type: "image",
    restricted: true,
    header: true,
    imageSrc: (record) =>
      `/api/doi-tuong/${record.id}/hinh-anh?v=${record.hinhAnh}`,
    maxBytes: HINH_ANH_MAX_BYTES,
    typeError: HINH_ANH_TYPE_ERROR,
    sizeError: HINH_ANH_SIZE_ERROR,
  },
  { name: "ghiChu", label: "Ghi chú", type: "textarea", wide: true },
]

const filters = (rows: DoiTuong[]) => [
  khuPhoFilter,
  {
    columnId: "loai",
    allLabel: "Tất cả loại đối tượng",
    options: typeOptions(LOAI_DOI_TUONG, rows.map(doiTuongType)),
  },
  {
    columnId: "tinhTrang",
    allLabel: "Tất cả tình trạng",
    options: TINH_TRANG_DOI_TUONG,
  },
]

const toRows = (records: DoiTuong[]) => records

const view = { columnId: "hoTen", title: "Thông tin đối tượng" }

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
      excelUrl="/api/doi-tuong"
      excelSectionColumn="loai"
      schema={doiTuongInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={doiTuongColumns}
      toRows={toRows}
      filters={filters}
      search={{ columnId: "hoTen", placeholder: "Tìm theo tên, khu phố" }}
      initialFilters={initialFilters}
      adminOnlyWrite
      view={view}
      recordLabel={(record) => record.hoTen}
    />
  )
}
