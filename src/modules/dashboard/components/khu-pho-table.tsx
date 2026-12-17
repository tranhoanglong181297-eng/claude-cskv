"use client"

import { useState } from "react"

import { usePreferenceStore } from "@/components/preferences/preferences-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { khuPhoLabel, type KhuPho } from "@/config/khu-pho"
import { formatNumber } from "@/lib/format"
import { UNCLASSIFIED } from "@/lib/record-types"

import type {
  ComparisonFigures,
  DashboardData,
} from "../services/dashboard-stats"

type Column = {
  id: string
  title: string
  value: (figures: ComparisonFigures) => number
}

const DOI_TUONG: Column = { id: "doiTuong", title: "Đối tượng", value: (f) => f.doiTuong }
const CO_SO: Column = {
  id: "coSoAntt",
  title: "Cơ sở ANTT đang hoạt động",
  value: (f) => f.coSoAntt,
}

const SUMMARY: Column[] = [
  DOI_TUONG,
  CO_SO,
  { id: "soHo", title: "Tổng hộ", value: (f) => f.soHo },
  { id: "soThuongTru", title: "Thường trú", value: (f) => f.soThuongTru },
  { id: "soTamTru", title: "Tạm trú", value: (f) => f.soTamTru },
  { id: "soNhanKhau", title: "Tổng nhân khẩu", value: (f) => f.soNhanKhau },
]

const detailColumns = (
  types: DashboardData["comparison"]["types"]
): Column[] => [
  DOI_TUONG,
  ...types.doiTuong.map(
    ({ key, label }): Column => ({
      id: `doiTuong-${key}`,
      title: key === UNCLASSIFIED ? "Đối tượng chưa phân loại" : label,
      value: (f) => f.doiTuongByType[key] ?? 0,
    })
  ),
  { id: "coSo", title: "Tổng cơ sở", value: (f) => f.coSo },
  ...types.coSo.map(
    ({ key, label }): Column => ({
      id: `coSo-${key}`,
      title: key === UNCLASSIFIED ? "Cơ sở chưa phân loại" : label,
      value: (f) => f.coSoByType[key] ?? 0,
    })
  ),
]

function Figures({
  columns,
  figures,
}: {
  columns: Column[]
  figures: ComparisonFigures
}) {
  return (
    <>
      {columns.map(({ id, value }) => (
        <TableCell key={id} className="text-right tabular-nums">
          {formatNumber(value(figures))}
        </TableCell>
      ))}
    </>
  )
}

export function KhuPhoTable({
  comparison,
  selected,
}: {
  comparison: DashboardData["comparison"]
  selected: KhuPho[]
}) {
  const { rows, total, types } = comparison
  const store = usePreferenceStore()
  const [view, setView] = useState(() =>
    store.get("page-dashboard-tab") === "detail" ? "detail" : "summary"
  )
  const detail = view === "detail"
  const columns = detail ? detailColumns(types) : SUMMARY

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <CardTitle>So sánh các khu phố</CardTitle>
          <CardDescription>
            {detail
              ? "Đối tượng theo loại và cơ sở kinh doanh (mọi trạng thái) theo loại hình. Cơ sở đa ngành nghề được tính ở từng ngành."
              : "Số hộ và nhân khẩu lấy theo số liệu mới nhất của từng khu phố."}
          </CardDescription>
        </div>
        <Tabs
          value={view}
          onValueChange={(value) => {
            setView(value)
            store.set("page-dashboard-tab", value)
          }}
        >
          <TabsList>
            <TabsTrigger value="summary">Tổng hợp</TabsTrigger>
            <TabsTrigger value="detail">Chi tiết</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>STT</TableHead>
              <TableHead>Khu phố</TableHead>
              {columns.map(({ id, title }) => (
                <TableHead key={id} className="text-right">
                  {title}
                </TableHead>
              ))}
              {detail ? null : (
                <TableHead className="text-right">Ngày cập nhật</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow
                key={row.khuPho}
                data-state={
                  selected.includes(row.khuPho) ? "selected" : undefined
                }
              >
                <TableCell className="text-muted-foreground tabular-nums">
                  {index + 1}
                </TableCell>
                <TableCell className="font-medium">
                  {khuPhoLabel(row.khuPho)}
                </TableCell>
                <Figures columns={columns} figures={row} />
                {detail ? null : (
                  <TableCell className="text-right">
                    {row.ngay[0] ?? "—"}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2} className="font-semibold">
                Toàn phường
              </TableCell>
              <Figures columns={columns} figures={total} />
              {detail ? null : <TableCell />}
            </TableRow>
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  )
}
