"use client"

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
import { khuPhoLabel, type KhuPho } from "@/config/khu-pho"

import type {
  ComparisonFigures,
  DashboardData,
} from "../services/dashboard-stats"

const number = new Intl.NumberFormat("vi-VN")

const COLUMNS = [
  { key: "doiTuong", title: "Đối tượng" },
  { key: "coSoAntt", title: "Cơ sở ANTT đang hoạt động" },
  { key: "soHo", title: "Số hộ" },
  { key: "soThuongTru", title: "Thường trú" },
  { key: "soTamTru", title: "Tạm trú" },
  { key: "soNhanKhau", title: "Tổng nhân khẩu" },
] as const

function Figures({ figures }: { figures: ComparisonFigures }) {
  return (
    <>
      {COLUMNS.map(({ key }) => (
        <TableCell key={key} className="text-right tabular-nums">
          {number.format(figures[key])}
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
  const { rows, total } = comparison

  return (
    <Card>
      <CardHeader>
        <CardTitle>So sánh các khu phố</CardTitle>
        <CardDescription>
          Số hộ và nhân khẩu lấy theo kỳ mới nhất của từng khu phố.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khu phố</TableHead>
              {COLUMNS.map(({ key, title }) => (
                <TableHead key={key} className="text-right">
                  {title}
                </TableHead>
              ))}
              <TableHead className="text-right">Kỳ số liệu</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.khuPho}
                data-state={
                  selected.includes(row.khuPho) ? "selected" : undefined
                }
              >
                <TableCell className="font-medium">
                  {khuPhoLabel(row.khuPho)}
                </TableCell>
                <Figures figures={row} />
                <TableCell className="text-right">
                  {row.ky[0] ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">Toàn phường</TableCell>
              <Figures figures={total} />
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  )
}
