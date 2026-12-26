import { Award, Medal, Star } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import {
  DANH_HIEU_THI_DUA,
  XEP_LOAI_CONG_VIEC,
  type DanhHieuThiDua,
  type XepLoaiCongViec,
} from "@/config/xep-loai-hang-nam"
import { formatNumber, labelOf } from "@/lib/format"

import type { XepLoai } from "../services/types/xep-loai-types"

/** One record per year, so counting records counts years. */
export function XepLoaiSummary({ records }: { records: XepLoai[] }) {
  const danhHieu = (value: DanhHieuThiDua) => ({
    title: labelOf(DANH_HIEU_THI_DUA, value),
    years: records.filter((record) => record.danhHieu === value).length,
  })
  const xepLoai = (value: XepLoaiCongViec) => ({
    title: labelOf(XEP_LOAI_CONG_VIEC, value),
    years: records.filter((record) => record.xepLoai === value).length,
  })
  const cards = [
    { ...danhHieu("chien_si_thi_dua_co_so"), icon: Award },
    { ...danhHieu("chien_si_tien_tien"), icon: Medal },
    { ...xepLoai("hoan_thanh_xuat_sac"), icon: Star },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map(({ title, years, icon: Icon }) => (
        <Card key={title}>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {title}
              </p>
              <p className="mt-1 text-3xl font-bold">
                {formatNumber(years)}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  năm
                </span>
              </p>
            </div>
            <div className="rounded-lg bg-secondary p-3">
              <Icon className="size-6" aria-hidden />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
