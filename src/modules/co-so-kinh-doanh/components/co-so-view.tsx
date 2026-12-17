"use client"

import { useMemo } from "react"
import type { ColumnFiltersState } from "@tanstack/react-table"
import { useSession } from "next-auth/react"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type {
  FormField,
  FormValues,
} from "@/components/records/record-form-dialog"
import { updatedAtField } from "@/components/records/updated-at"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"
import { UNCLASSIFIED, nganhTypes, typeOptions } from "@/lib/record-types"

import { coSoService } from "../services/co-so-services"
import {
  CO_QUAN_QUAN_LY,
  LOAI_HINH_CO_SO,
  LOAI_HINH_KINH_DOANH,
  LOAI_NGANH_ANTT,
  TINH_TRANG_GIAY_ANTT,
  TRANG_THAI_CO_SO,
  coSoInputSchema,
  isChuaCapGiayAntt,
  type CoSo,
} from "../services/types/co-so-types"
import { coSoColumns } from "./columns"

const conditional = {
  visibleWhen: (values: FormValues) =>
    values.loaiHinh === "co_dkantt",
}

const fields: FormField[] = [
  { ...khuPhoField, wide: true },
  { ...updatedAtField, wide: true },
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
    header: true,
  },
  {
    name: "namSinhChuCoSo",
    label: "Năm sinh",
    type: "number",
    nullWhenEmpty: true,
    placeholder: "VD: 1980",
  },
  {
    name: "soCccdChuCoSo",
    label: "Số CCCD",
    type: "text",
    digitsOnly: true,
    maxLength: 12,
  },
  {
    name: "soDienThoai",
    label: "Số điện thoại",
    type: "text",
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
  {
    name: "nganhNghe",
    label: "Ngành nghề",
    type: "text",
    visibleWhen: (values) => values.loaiHinh === "khac",
  },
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
    type: "multiselect",
    options: LOAI_NGANH_ANTT,
    required: true,
    wide: true,
    ...conditional,
  },
  {
    name: "soGiayChungNhan",
    label: "Số giấy chứng nhận đủ điều kiện ANTT",
    type: "text",
    ...conditional,
  },
  {
    name: "tinhTrangGiayAntt",
    label: "Tình trạng Giấy ANTT",
    type: "select",
    options: TINH_TRANG_GIAY_ANTT,
    required: true,
    ...conditional,
  },
  { name: "ngayCap", label: "Ngày cấp", type: "date", ...conditional },
  { name: "soGpkd", label: "Số GPKD", type: "text", ...conditional },
  {
    name: "soNhanVien",
    label: "Số nhân viên",
    type: "number",
    nullWhenEmpty: true,
    ...conditional,
  },
  {
    name: "coQuanQuanLy",
    label: "Cơ quan quản lý",
    type: "select",
    options: CO_QUAN_QUAN_LY,
    required: true,
    ...conditional,
  },
  {
    name: "loaiHinhKinhDoanh",
    label: "Loại hình",
    type: "select",
    options: LOAI_HINH_KINH_DOANH,
    required: true,
    ...conditional,
  },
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

const filters = (rows: CoSo[]) => [
  khuPhoFilter,
  {
    columnId: "loaiHinh",
    allLabel: "Tất cả loại hình",
    options: typeOptions(
      LOAI_HINH_CO_SO,
      rows.map((r) => r.loaiHinh)
    ).filter((o) => o.value !== UNCLASSIFIED),
  },
  {
    columnId: "loaiNganhAntt",
    allLabel: "Tất cả loại ngành nghề",
    options: typeOptions(LOAI_NGANH_ANTT, rows.flatMap(nganhTypes)),
    multiple: { noun: "ngành nghề", maxNames: 1 },
  },
  {
    columnId: "tinhTrangGiayAntt",
    allLabel: "Tất cả tình trạng Giấy ANTT",
    options: TINH_TRANG_GIAY_ANTT,
  },
  {
    columnId: "coQuanQuanLy",
    allLabel: "Tất cả cơ quan quản lý",
    options: CO_QUAN_QUAN_LY,
  },
  {
    columnId: "trangThai",
    allLabel: "Tất cả trạng thái",
    options: TRANG_THAI_CO_SO,
  },
]

// Light red row (#FEE2E2) with dark text; the same on desktop and mobile.
const CHUA_CAP_ROW_CLASS =
  "bg-[#FEE2E2] text-red-950 hover:bg-[#FECACA] [&_button]:text-red-950"

const toRows = (records: CoSo[]) => records

const view = { columnId: "tenCoSo", title: "Thông tin cơ sở" }

// Optional detail columns start hidden; the "Hiển thị" menu turns them on.
const initialVisibility = {
  namSinhChuCoSo: false,
  soCccdChuCoSo: false,
  soGpkd: false,
  soNhanVien: false,
  loaiHinhKinhDoanh: false,
}

const PERSONAL_DATA_FIELD = "soCccdChuCoSo"

/** Mirror the industry selection in the URL (?loaiNganhAntt=a,b) without
 * re-running the server page, so a reload or shared link keeps it. */
function syncIndustryToUrl(filters: ColumnFiltersState) {
  const selected = filters.find((f) => f.id === "loaiNganhAntt")?.value
  const url = new URL(window.location.href)
  if (Array.isArray(selected) && selected.length > 0) {
    url.searchParams.set("loaiNganhAntt", selected.join(","))
  } else {
    url.searchParams.delete("loaiNganhAntt")
  }
  window.history.replaceState(window.history.state, "", url)
}

export function CoSoView({
  initialFilters,
}: {
  initialFilters: ColumnFiltersState
}) {
  // The owner's CCCD is personal data: admins only (the API enforces it too).
  const { data: session } = useSession()
  const isAdmin = hasAdminAccess(session?.user)
  const visibleFields = useMemo(
    () =>
      isAdmin ? fields : fields.filter((f) => f.name !== PERSONAL_DATA_FIELD),
    [isAdmin]
  )
  const visibleColumns = useMemo(
    () =>
      isAdmin
        ? coSoColumns
        : coSoColumns.filter(
            (c) =>
              (c as { accessorKey?: string }).accessorKey !==
              PERSONAL_DATA_FIELD
          ),
    [isAdmin]
  )

  return (
    <RecordPage
      title="Cơ sở kinh doanh"
      description="Cơ sở kinh doanh trên địa bàn, gồm cả ngành nghề kinh doanh có điều kiện về ANTT."
      noun="cơ sở"
      service={coSoService}
      excelUrl="/api/co-so-kinh-doanh"
      excelSectionColumn="loaiHinh"
      schema={coSoInputSchema}
      fields={visibleFields}
      defaultValues={{
        trangThai: "dang_hoat_dong",
        loaiHinh: "co_dkantt",
        tinhTrangGiayAntt: "chua_cap",
      }}
      columns={visibleColumns}
      initialVisibility={initialVisibility}
      toRows={toRows}
      rowClassName={(record) =>
        isChuaCapGiayAntt(record) ? CHUA_CAP_ROW_CLASS : undefined
      }
      filters={filters}
      search={{ columnId: "tenCoSo", placeholder: "Tìm theo tên cơ sở, khu phố" }}
      initialFilters={initialFilters}
      onFiltersChange={syncIndustryToUrl}
      view={view}
      recordLabel={(record) => record.tenCoSo}
    />
  )
}
