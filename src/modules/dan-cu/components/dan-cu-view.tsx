"use client"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"
import { khuPhoLabel } from "@/config/khu-pho"

import {
  LATEST_PERIOD,
  dateLabel,
  latestPerKhuPho,
  tongHo,
  tongNhanKhau,
} from "../services/dan-cu-periods"
import { danCuService } from "../services/dan-cu-services"
import {
  danCuInputSchema,
  type DanCu,
  type DanCuInput,
} from "../services/types/dan-cu-types"
import { SEARCH_COLUMN, danCuColumns, type DanCuRow } from "./columns"

const count = (name: string, label: string): FormField => ({
  name,
  label,
  type: "number",
})

// Shown in the details only: the date and the totals are never entered.
const derived = (
  name: string,
  label: string,
  value: (record: DanCu) => string | number | null
): FormField => ({
  name,
  label,
  type: "computed",
  compute: (_values, record) => String(value(record as DanCu) ?? ""),
  viewOnly: true,
})

const fields: FormField[] = [
  khuPhoField,
  derived("ngayCapNhat", "Ngày cập nhật", dateLabel),
  count("soThuongTru", "Nhân khẩu thường trú"),
  count("hoThuongTru", "Hộ thường trú"),
  count("soTamTru", "Nhân khẩu tạm trú"),
  count("hoTamTru", "Hộ tạm trú"),
  derived("tongNhanKhau", "Tổng nhân khẩu", tongNhanKhau),
  derived("tongHo", "Tổng hộ", tongHo),
]

const view = { columnId: "khuPho", title: "Thông tin số liệu dân cư" }

function toRows(records: DanCu[]): DanCuRow[] {
  const latestIds = new Set(latestPerKhuPho(records).map((r) => r.id))
  return records.map((record) => ({
    ...record,
    isLatest: latestIds.has(record.id),
  }))
}

function filters(rows: DanCuRow[]) {
  const dates = [...new Set(rows.map((r) => r.ngayCapNhat))].sort().reverse()

  return [
    khuPhoFilter,
    {
      columnId: "ngayCapNhat",
      param: "ngay",
      allLabel: "Tất cả ngày",
      options: [
        { value: LATEST_PERIOD, label: "Số liệu mới nhất" },
        ...dates.map((date) => ({
          value: date,
          label: `Ngày ${dateLabel({ ngayCapNhat: date })}`,
        })),
      ],
    },
  ]
}

// The newest figures until the user picks a date (?ngay=tat-ca shows every one).
const defaultFilters = [{ id: "ngayCapNhat", value: LATEST_PERIOD }]

export function DanCuView() {
  return (
    <RecordPage<DanCu, DanCuInput, DanCuRow>
      title="Dân cư"
      description="Số hộ và nhân khẩu của từng khu phố. Mỗi lần lưu được ghi theo ngày hôm nay; số liệu các ngày trước được giữ lại."
      noun="số liệu"
      service={danCuService}
      excelUrl="/api/dan-cu"
      schema={danCuInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={danCuColumns}
      toRows={toRows}
      filters={filters}
      persistKey="table-dan-cu"
      defaultFilters={defaultFilters}
      view={view}
      initialSorting={[
        { id: "ngayCapNhat", desc: true },
        { id: "khuPho", desc: false },
      ]}
      initialVisibility={{ [SEARCH_COLUMN]: false }}
      search={{ columnId: SEARCH_COLUMN, placeholder: "Tìm theo khu phố, ngày cập nhật" }}
      recordLabel={(r) =>
        `Số liệu khu phố ${khuPhoLabel(r.khuPho)} ngày ${dateLabel(r)}`
      }
    />
  )
}
