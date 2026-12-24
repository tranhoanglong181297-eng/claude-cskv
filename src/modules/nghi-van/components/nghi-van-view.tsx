"use client"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"
import { formatDateTime } from "@/lib/format"

import { nghiVanService } from "../services/nghi-van-services"
import {
  LOAI_NGHI_VAN,
  nghiVanInputSchema,
  type NghiVan,
} from "../services/types/nghi-van-types"
import { nghiVanColumns } from "./columns"
import { HinhAnhField } from "./hinh-anh-field"
import { LienQuanField } from "./lien-quan-field"

/** Set by the server, so it only appears in the read-only details. */
const audit = (
  name: string,
  label: string,
  read: (record: NghiVan) => string
): FormField => ({
  name,
  label,
  type: "computed",
  compute: (_values, record) => read(record as unknown as NghiVan),
  viewOnly: true,
})

const fields: FormField[] = [
  {
    name: "loai",
    label: "Loại",
    type: "select",
    options: LOAI_NGHI_VAN,
    required: true,
    placeholder: "Chọn loại",
  },
  khuPhoField,
  {
    name: "ten",
    label: "Tên người / Tụ điểm",
    type: "text",
    required: true,
    maxLength: 200,
    wide: true,
  },
  {
    name: "thongTin",
    label: "Thông tin nghi vấn",
    type: "textarea",
    required: true,
    wide: true,
  },
  {
    name: "lienQuan",
    label: "Đối tượng liên quan",
    type: "custom",
    render: (props) => <LienQuanField {...props} />,
    wide: true,
  },
  {
    name: "diaChi",
    label: "Địa chỉ",
    type: "text",
    maxLength: 300,
    wide: true,
  },
  { name: "ghiChu", label: "Ghi chú", type: "textarea", wide: true },
  {
    name: "hinhAnh",
    label: "Hình ảnh liên quan",
    type: "custom",
    render: (props) => <HinhAnhField {...props} />,
    wide: true,
  },
  audit("nguoiTao", "Người tạo", (r) => r.nguoiTao ?? ""),
  audit("createdAt", "Thời điểm tạo", (r) => formatDateTime(r.createdAt)),
  audit("nguoiCapNhat", "Người cập nhật", (r) => r.nguoiCapNhat ?? ""),
  audit("updatedAt", "Thời điểm cập nhật", (r) => formatDateTime(r.updatedAt)),
]

const filters = () => [
  { columnId: "loai", allLabel: "Tất cả loại", options: LOAI_NGHI_VAN },
  khuPhoFilter,
]

const toRows = (records: NghiVan[]) => records

// Optional columns start hidden; the "Hiển thị" menu turns them on.
const initialVisibility = { ghiChu: false, nguoiCapNhat: false }

const view = { columnId: "ten", title: "Thông tin nghi vấn" }

export function NghiVanView() {
  return (
    <RecordPage
      title="Người, tụ điểm nghi vấn"
      description="Thông tin nghi vấn chưa được xác minh. Dữ liệu nhạy cảm, không chia sẻ ra ngoài."
      noun="thông tin nghi vấn"
      service={nghiVanService}
      excelUrl="/api/nghi-van"
      schema={nghiVanInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={nghiVanColumns}
      toRows={toRows}
      filters={filters}
      search={{
        columnId: "ten",
        placeholder: "Tìm theo tên, nội dung, địa chỉ",
      }}
      initialVisibility={initialVisibility}
      persistKey="table-nghi-van"
      adminOnlyWrite
      view={view}
      viewInMenu
      recordLabel={(record) => record.ten}
    />
  )
}
