"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatNumber } from "@/lib/format"

import { compareGroups, tongTaiSan } from "../services/ke-khai-compare"
import type { DanhMucInput, KeKhai } from "../services/types/tai-san-types"

/** "+1.500.000", "-200.000" or "0". */
export const signedNumber = (value: number) =>
  `${value > 0 ? "+" : ""}${formatNumber(value)}`

/** One declaration next to the previous one, per asset group. */
export function SoSanhTable({
  before,
  after,
  nhomTaiSan,
}: {
  before?: KeKhai
  after: KeKhai
  nhomTaiSan: DanhMucInput["nhomTaiSan"]
}) {
  if (!before) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium">So sánh với năm trước</p>
        <p className="text-sm text-muted-foreground">
          Chưa có bản kê khai của năm trước để so sánh.
        </p>
      </div>
    )
  }

  const groups = compareGroups(
    before.taiSan ?? [],
    after.taiSan ?? [],
    nhomTaiSan.map((nhom) => nhom.value)
  )
  const rows = [
    ...groups.map((group) => ({
      key: group.nhom,
      label: nhomTaiSan.find((n) => n.value === group.nhom)?.label ?? "Khác",
      counts: `${group.soTruoc} → ${group.soNay}`,
      truoc: group.truoc,
      nay: group.nay,
      strong: false,
    })),
    {
      key: "_tong",
      label: "Tổng tài sản",
      counts: `${before.taiSan?.length ?? 0} → ${after.taiSan?.length ?? 0}`,
      truoc: tongTaiSan(before),
      nay: tongTaiSan(after),
      strong: true,
    },
    // Unknown income is not zero income: compare only when both are known.
    ...(typeof before.tongThuNhap === "number" &&
    typeof after.tongThuNhap === "number"
      ? [
          {
            key: "_thu_nhap",
            label: "Tổng thu nhập",
            counts: "",
            truoc: before.tongThuNhap,
            nay: after.tongThuNhap,
            strong: true,
          },
        ]
      : []),
  ]

  return (
    <div className="min-w-0 space-y-2">
      <p className="text-sm font-medium">
        So sánh năm {after.nam} với năm {before.nam} (đồng)
      </p>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nhóm tài sản</TableHead>
              <TableHead className="text-right">Số lượng</TableHead>
              <TableHead className="text-right">Năm {before.nam}</TableHead>
              <TableHead className="text-right">Năm {after.nam}</TableHead>
              <TableHead className="text-right">Chênh lệch</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.key}
                className={row.strong ? "font-medium" : undefined}
              >
                <TableCell>{row.label}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.counts}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(row.truoc)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(row.nay)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {signedNumber(row.nay - row.truoc)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
