"use client"

import { useMemo } from "react"
import { useSession } from "next-auth/react"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"
import { updatedAtField } from "@/components/records/updated-at"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"

import { diaDiemService } from "../services/dia-diem-services"
import {
  diaDiemInputSchema,
  type DiaDiem,
} from "../services/types/dia-diem-types"
import { SEARCH_COLUMN, diaDiemColumns } from "./columns"

const fields: FormField[] = [
  { name: "tenDiaDiem", label: "Tên địa điểm", type: "text", required: true, wide: true },
  { name: "chuDiaDiem", label: "Chủ địa điểm", type: "text" },
  {
    name: "namSinh",
    label: "Sinh năm",
    type: "number",
    nullWhenEmpty: true,
    placeholder: "VD: 1980",
  },
  {
    name: "soCccd",
    label: "Số CCCD",
    type: "text",
    digitsOnly: true,
    maxLength: 12,
  },
  khuPhoField,
  { name: "diaChi", label: "Địa chỉ", type: "text", wide: true },
  {
    name: "viTri",
    label: "Vị trí địa điểm trên bản đồ",
    type: "location",
    latName: "viDo",
    lngName: "kinhDo",
    wide: true,
  },
  { name: "ghiChu", label: "Ghi chú", type: "textarea", wide: true },
  { ...updatedAtField, wide: true },
  {
    name: "hinhAnh",
    label: "Hình ảnh",
    type: "image",
    header: true,
    pasteable: true,
    imageSrc: (record) =>
      `/api/dia-diem-nguoi-nuoc-ngoai/${record.id}/hinh-anh?v=${record.hinhAnh}`,
    maxBytes: HINH_ANH_MAX_BYTES,
    typeError: HINH_ANH_TYPE_ERROR,
    sizeError: HINH_ANH_SIZE_ERROR,
  },
]

const filters = () => [khuPhoFilter]
const toRows = (records: DiaDiem[]) => records

const view = { columnId: "tenDiaDiem", title: "Thông tin địa điểm" }

// The date of the last change is available from "Hiển thị".
const initialVisibility = { [SEARCH_COLUMN]: false, updatedAt: false }

const PERSONAL_DATA_FIELD = "soCccd"

export function DiaDiemView() {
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
        ? diaDiemColumns
        : diaDiemColumns.filter(
            (c) =>
              (c as { accessorKey?: string }).accessorKey !==
              PERSONAL_DATA_FIELD
          ),
    [isAdmin]
  )

  return (
    <RecordPage
      title="Địa điểm người nước ngoài"
      description="Các địa điểm có người nước ngoài lưu trú, làm việc hoặc hoạt động trên địa bàn."
      noun="địa điểm"
      service={diaDiemService}
      excelUrl="/api/dia-diem-nguoi-nuoc-ngoai"
      schema={diaDiemInputSchema}
      fields={visibleFields}
      defaultValues={{}}
      columns={visibleColumns}
      initialVisibility={initialVisibility}
      toRows={toRows}
      filters={filters}
      search={{
        columnId: SEARCH_COLUMN,
        placeholder: "Tìm theo tên, chủ địa điểm, CCCD, địa chỉ",
      }}
      persistKey="table-dia-diem-nguoi-nuoc-ngoai"
      view={view}
      viewInMenu
      duplicateConfirm={{
        title: "Số CCCD đã tồn tại",
        confirmLabel: "Vẫn lưu",
        declined: "Chưa lưu địa điểm.",
      }}
      recordLabel={(record) => record.tenDiaDiem}
    />
  )
}
