"use client"

import type { ColumnFiltersState } from "@tanstack/react-table"

import { RecordPage } from "@/components/records/record-page"
import type { FormField } from "@/components/records/record-form-dialog"

import {
  LATEST_PERIOD,
  latestRecord,
  periodKey,
  periodLabel,
} from "../services/dan-cu-periods"
import { danCuService } from "../services/dan-cu-services"
import {
  danCuInputSchema,
  type DanCu,
  type DanCuInput,
} from "../services/types/dan-cu-types"
import { danCuColumns, type DanCuRow } from "./columns"

const fields: FormField[] = [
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
  const latestId = latestRecord(records)?.id
  return records.map((record) => ({
    ...record,
    isLatest: record.id === latestId,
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
      description="Số hộ và nhân khẩu của toàn khu phố, cập nhật theo từng tháng."
      noun="số liệu"
      service={danCuService}
      schema={danCuInputSchema}
      fields={fields}
      defaultValues={{ thang: now.getMonth() + 1, nam: now.getFullYear() }}
      columns={danCuColumns}
      toRows={toRows}
      filters={filters}
      initialFilters={initialFilters}
      initialSorting={[{ id: "ky", desc: true }]}
      recordLabel={(r) => `Số liệu kỳ ${periodLabel(r)}`}
    />
  )
}
