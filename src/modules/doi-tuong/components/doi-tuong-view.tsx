"use client"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField, FormValues } from "@/components/records/record-form-dialog"
import { updatedAtField } from "@/components/records/updated-at"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"
import { doiTuongTypes, typeOptions } from "@/lib/record-types"

import { doiTuongService } from "../services/doi-tuong-services"
import {
  DIEN_QUAN_LY,
  GIOI_TINH,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  doiTuongInputSchema,
  type DoiTuong,
} from "../services/types/doi-tuong-types"
import { doiTuongColumns } from "./columns"
import { renderEndedManagement } from "./ended-management-item"
import { ManagementEndButton } from "./management-end-button"

// "Diện quản lý" applies whenever "Ma túy" is among the chosen types.
const isDrugs = (values: FormValues) =>
  Array.isArray(values.loai) && (values.loai as string[]).includes("ma_tuy")
const hasDienQuanLy = (values: FormValues) =>
  isDrugs(values) && Boolean(values.dienQuanLy)
const dienQuanLyRow = {
  row: "dien-quan-ly",
  visibleWhen: hasDienQuanLy,
  hideInView: true,
} as const

// "Thi hành án cộng đồng" has its own group of fields, independent of "Ma túy".
const isSentence = (values: FormValues) =>
  Array.isArray(values.loai) &&
  (values.loai as string[]).includes("thi_hanh_an_cong_dong")
const sentenceField = {
  visibleWhen: isSentence,
  hideInView: true,
} as const
const sentenceRow = { row: "thi-hanh-an-ngay", ...sentenceField } as const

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
    header: true,
  },
  {
    name: "namSinh",
    label: "Ngày, tháng, năm sinh",
    type: "text",
    required: true,
    placeholder: "yyyy, mm/yyyy hoặc dd/mm/yyyy",
    maxLength: 10,
  },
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
    type: "multiselect",
    options: LOAI_DOI_TUONG,
    wide: true,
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
    name: "dienQuanLy",
    label: "Diện quản lý",
    type: "select",
    options: DIEN_QUAN_LY,
    clearable: true,
    wide: true,
    visibleWhen: isDrugs,
    hideInView: true,
  },
  {
    name: "dienQuanLyTuNgay",
    label: "Từ ngày",
    type: "date",
    ...dienQuanLyRow,
  },
  {
    name: "dienQuanLyDenNgay",
    label: "Đến ngày",
    type: "date",
    ...dienQuanLyRow,
  },
  {
    name: "soQuyetDinh",
    label: "Số quyết định",
    type: "text",
    maxLength: 100,
    ...dienQuanLyRow,
  },
  {
    name: "thadToiDanh",
    label: "Tội danh",
    type: "text",
    maxLength: 300,
    wide: true,
    section: "Thi hành án cộng đồng",
    ...sentenceField,
  },
  {
    name: "thadHinhPhat",
    label: "Hình phạt",
    type: "text",
    maxLength: 300,
    wide: true,
    ...sentenceField,
  },
  {
    name: "thadTand",
    label: "TAND xử",
    type: "text",
    maxLength: 200,
    ...sentenceField,
  },
  {
    name: "thadSoBanAn",
    label: "Số bản án/quyết định",
    type: "text",
    maxLength: 100,
    ...sentenceField,
  },
  { name: "thadTuNgay", label: "Từ ngày", type: "date", ...sentenceRow },
  { name: "thadDenNgay", label: "Đến ngày", type: "date", ...sentenceRow },
  {
    name: "tienAnTienSu",
    label: "Tiền án, tiền sự",
    type: "list",
    itemFields: [
      { name: "hanhVi", label: "Hành vi" },
      { name: "coQuanXuLy", label: "Tòa/Công an xử lý" },
      { name: "hinhThucXuLy", label: "Hình thức xử lý" },
    ],
    readOnlyItem: renderEndedManagement,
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
    options: typeOptions(LOAI_DOI_TUONG, rows.flatMap(doiTuongTypes)),
  },
  {
    columnId: "tinhTrang",
    allLabel: "Tất cả tình trạng",
    options: TINH_TRANG_DOI_TUONG,
  },
]

const toRows = (records: DoiTuong[]) => records

const view = { columnId: "hoTen", title: "Thông tin đối tượng" }

export function DoiTuongView() {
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
      persistKey="table-doi-tuong"
      adminOnlyWrite
      view={view}
      recordLabel={(record) => record.hoTen}
      viewActions={(record, { reload, close }) => (
        <ManagementEndButton
          record={record}
          onDone={async () => {
            close()
            await reload()
          }}
        />
      )}
    />
  )
}
