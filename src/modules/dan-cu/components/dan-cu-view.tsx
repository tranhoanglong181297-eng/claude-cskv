"use client"

import type { ColumnFiltersState } from "@tanstack/react-table"

import { khuPhoField, khuPhoFilter } from "@/components/records/khu-pho"
import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"
import { khuPhoLabel } from "@/config/khu-pho"

import {
  LATEST_PERIOD,
  latestPerKhuPho,
  periodKey,
  periodLabel,
} from "../services/dan-cu-periods"
import { danCuService } from "../services/dan-cu-services"
import {
  danCuInputSchema,
  type DanCu,
  type DanCuInput,
} from "../services/types/dan-cu-types"
import { SEARCH_COLUMN, danCuColumns, type DanCuRow } from "./columns"

const fields: FormField[] = [
  { ...khuPhoField, wide: true },
  { name: "thang", label: "Tháng", type: "number", required: true },
  { name: "nam", label: "Năm", type: "number", required: true },
  { name: "soHo", label: "Số hộ", type: "number", required: true, wide: true },
  {
    name: "soThuongTru",
    label: "Nhân khẩu thường trú",
    type: "number",
    required: true,
  },
  {
    name: "soTamTru",
    label: "Nhân khẩu tạm trú",
    type: "number",
    required: true,
  },
]

function toRows(records: DanCu[]): DanCuRow[] {
  const latestIds = new Set(latestPerKhuPho(records).map((r) => r.id))
  return records.map((record) => ({
    ...record,
    isLatest: latestIds.has(record.id),
  }))
}

function filters(rows: DanCuRow[]) {
  const periods = [
    ...new Map(
      [...rows]
        .sort((a, b) => periodKey(b) - periodKey(a))
        .map((r) => [periodLabel(r), r])
    ).keys(),
  ]

  return [
    khuPhoFilter,
    {
      columnId: "ky",
      allLabel: "Tất cả kỳ",
      options: [
        { value: LATEST_PERIOD, label: "Kỳ mới nhất" },
        ...periods.map((p) => ({ value: p, label: `Kỳ ${p}` })),
      ],
    },
  ]
}

export function DanCuView({
  initialFilters,
}: {
  initialFilters: ColumnFiltersState
}) {
  const now = new Date()

  return (
    <RecordPage<DanCu, DanCuInput, DanCuRow>
      title="Dân cư"
      description="Số hộ và nhân khẩu của từng khu phố, cập nhật theo từng tháng."
      noun="số liệu"
      service={danCuService}
      excelUrl="/api/dan-cu"
      schema={danCuInputSchema}
      fields={fields}
      defaultValues={{ thang: now.getMonth() + 1, nam: now.getFullYear() }}
      columns={danCuColumns}
      toRows={toRows}
      filters={filters}
      initialFilters={initialFilters}
      initialSorting={[
        { id: "ky", desc: true },
        { id: "khuPho", desc: false },
      ]}
      initialVisibility={{ [SEARCH_COLUMN]: false }}
      search={{ columnId: SEARCH_COLUMN, placeholder: "Tìm theo khu phố, kỳ" }}
      recordLabel={(r) =>
        `Số liệu khu phố ${khuPhoLabel(r.khuPho)} kỳ ${periodLabel(r)}`
      }
    />
  )
}
