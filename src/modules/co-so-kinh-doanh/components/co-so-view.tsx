"use client"

import type { ColumnFiltersState } from "@tanstack/react-table"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type {
  FormField,
  FormValues,
} from "@/components/records/record-form-dialog"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"

import { coSoService } from "../services/co-so-services"
import {
  DIEU_KIEN_ANTT,
  LOAI_HINH_CO_SO,
  LOAI_NGANH_ANTT,
  TRANG_THAI_CO_SO,
  coSoInputSchema,
  type CoSo,
} from "../services/types/co-so-types"
import { coSoColumns } from "./columns"

const conditional = {
  visibleWhen: (values: FormValues) =>
    values.loaiHinh === "co_dkantt",
}

const fields: FormField[] = [
  { ...khuPhoField, wide: true },
  {
    name: "tenCoSo",
    label: "Tên cơ sở",
    type: "text",
    required: true,
    header: true,
  },
  {
    name: "chuCoSo",
    label: "Chủ cơ sở",
    type: "text",
    required: true,
    header: true,
  },
  {
    name: "soDienThoai",
    label: "Số điện thoại",
    type: "text",
    required: true,
  },
  {
    name: "diaChi",
    label: "Địa chỉ",
    type: "text",
    required: true,
    wide: true,
  },
  {
    name: "viTri",
    label: "Vị trí cơ sở trên bản đồ",
    type: "location",
    latName: "viDo",
    lngName: "kinhDo",
    wide: true,
  },
  { name: "nganhNghe", label: "Ngành nghề", type: "text", required: true },
  {
    name: "trangThai",
    label: "Trạng thái",
    type: "select",
    options: TRANG_THAI_CO_SO,
    required: true,
  },
  {
    name: "loaiHinh",
    label: "Loại hình cơ sở",
    type: "select",
    options: LOAI_HINH_CO_SO,
    required: true,
    wide: true,
  },
  {
    name: "coDieuKienAntt",
    label: "Điều kiện ANTT",
    type: "computed",
    compute: (_values, record) => (record.coDieuKienAntt ? "Có" : "Không"),
    viewOnly: true,
  },
  {
    name: "loaiNganhAntt",
    label: "Loại ngành nghề ANTT",
    type: "select",
    options: LOAI_NGANH_ANTT,
    required: true,
    ...conditional,
  },
  {
    name: "soGiayChungNhan",
    label: "Số giấy chứng nhận đủ điều kiện ANTT",
    type: "text",
    ...conditional,
  },
  { name: "ngayCap", label: "Ngày cấp", type: "date", ...conditional },
  {
    name: "hinhAnh",
    label: "Hình ảnh",
    type: "image",
    header: true,
    pasteable: true,
    imageSrc: (record) =>
      `/api/co-so-kinh-doanh/${record.id}/hinh-anh?v=${record.hinhAnh}`,
    maxBytes: HINH_ANH_MAX_BYTES,
    typeError: HINH_ANH_TYPE_ERROR,
    sizeError: HINH_ANH_SIZE_ERROR,
  },
]

const filters = () => [
  khuPhoFilter,
  {
    columnId: "loaiHinh",
    allLabel: "Tất cả loại hình",
    options: LOAI_HINH_CO_SO,
  },
  {
    columnId: "antt",
    allLabel: "Tất cả điều kiện ANTT",
    options: DIEU_KIEN_ANTT,
  },
  {
    columnId: "loaiNganhAntt",
    allLabel: "Tất cả loại ngành nghề",
    options: LOAI_NGANH_ANTT,
  },
  {
    columnId: "trangThai",
    allLabel: "Tất cả trạng thái",
    options: TRANG_THAI_CO_SO,
  },
]

const toRows = (records: CoSo[]) => records

const view = { columnId: "tenCoSo", title: "Thông tin cơ sở" }

export function CoSoView({
  initialFilters,
}: {
  initialFilters: ColumnFiltersState
}) {
  return (
    <RecordPage
      title="Cơ sở kinh doanh"
      description="Cơ sở kinh doanh trên địa bàn, gồm cả ngành nghề kinh doanh có điều kiện về ANTT."
      noun="cơ sở"
      service={coSoService}
      excelUrl="/api/co-so-kinh-doanh"
      schema={coSoInputSchema}
      fields={fields}
      defaultValues={{ trangThai: "dang_hoat_dong" }}
      columns={coSoColumns}
      toRows={toRows}
      filters={filters}
      search={{ columnId: "tenCoSo", placeholder: "Tìm theo tên cơ sở, khu phố" }}
      initialFilters={initialFilters}
      view={view}
      recordLabel={(record) => record.tenCoSo}
    />
  )
}
