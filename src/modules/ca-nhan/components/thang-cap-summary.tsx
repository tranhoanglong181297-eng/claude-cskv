"use client"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CAP_BAC_HAM, NIEN_HAN_NGHIEP_VU } from "@/config/cap-bac-ham"
import { formatDate, formatNumber, labelOf } from "@/lib/format"
import { cn } from "@/lib/utils"
import { todayInVietnam } from "@/modules/dan-cu/services/dan-cu-periods"

import {
  capBacHienTai,
  capBacKeTiep,
  daysBetween,
  ngayDenHan,
  TRANG_THAI_HAN,
  trangThaiHan,
  type TrangThaiHan,
} from "../services/thang-cap-term"
import type { ThangCap } from "../services/types/thang-cap-types"

const STATUS_CLASS: Record<TrangThaiHan, string> = {
  chua_den_han: "",
  sap_den_han:
    "border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
  da_du_thoi_han:
    "border-green-300 bg-green-100 text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-200",
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  )
}

function CurrentRank({ record, today }: { record: ThangCap; today: string }) {
  const next = capBacKeTiep(record.dien, record.capBacMoi)
  const date = ngayDenHan(record)
  const days = date ? daysBetween(today, date) : null
  const manual = Boolean(record.ngayDenHanTuNhap)
  const minimum =
    !manual &&
    record.dien === "nghiep_vu" &&
    NIEN_HAN_NGHIEP_VU[record.capBacMoi]?.toiThieu
  const note = manual ? " (tự nhập)" : minimum ? " (sớm nhất)" : ""

  return (
    <>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Item label="Cấp bậc hàm hiện tại">
          {labelOf(CAP_BAC_HAM, record.capBacMoi)}
        </Item>
        <Item label="Ngày hưởng">{formatDate(record.ngayHuong)}</Item>
        <Item label="Cấp bậc hàm tiếp theo">
          {next ? labelOf(CAP_BAC_HAM, next) : "Đã ở cấp bậc cao nhất"}
        </Item>
        <Item label="Ngày dự kiến">
          {date ? (
            <>
              {formatDate(date)}
              <span className="font-normal text-muted-foreground">{note}</span>
            </>
          ) : (
            "—"
          )}
        </Item>
        <Item label="Số ngày còn lại">
          {days === null
            ? "—"
            : days > 0
              ? `${formatNumber(days)} ngày`
              : days === 0
                ? "Đến hạn hôm nay"
                : `Đã qua ${formatNumber(-days)} ngày`}
        </Item>
      </dl>
      {!date && next ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Diện này không có thời hạn tính sẵn. Sửa bản ghi và nhập “Ngày đến hạn
          tự nhập” để theo dõi.
        </p>
      ) : null}
    </>
  )
}

export function ThangCapSummary({ records }: { records: ThangCap[] }) {
  const today = todayInVietnam()
  const { hienTai, sapHuong } = capBacHienTai(records, today)
  const date = hienTai ? ngayDenHan(hienTai) : null
  const status = date ? trangThaiHan(date, today) : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Thời hạn thăng cấp bậc hàm
          {status ? (
            <Badge variant="outline" className={cn(STATUS_CLASS[status])}>
              {TRANG_THAI_HAN[status]}
            </Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hienTai ? (
          <CurrentRank record={hienTai} today={today} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Chưa có cấp bậc hàm hiện tại. Thêm quyết định phong, thăng cấp bậc
            hàm để theo dõi thời hạn.
          </p>
        )}
        {sapHuong ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Đã có quyết định cấp bậc hàm{" "}
            {labelOf(CAP_BAC_HAM, sapHuong.capBacMoi)}, hưởng từ{" "}
            {formatDate(sapHuong.ngayHuong)}.
          </p>
        ) : null}
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          Đủ thời hạn chỉ là một trong các điều kiện xét thăng cấp bậc hàm.
        </p>
      </CardFooter>
    </Card>
  )
}
