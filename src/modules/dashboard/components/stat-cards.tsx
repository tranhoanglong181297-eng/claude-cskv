"use client"

import Link from "next/link"
import { House, ShieldAlert, Store, Users, type LucideIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { KHU_PHO, type KhuPho } from "@/config/khu-pho"
import {
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

import type { DashboardStats } from "../services/dashboard-stats"

const number = new Intl.NumberFormat("vi-VN")

const DOI_TUONG_HREF = "/doi-tuong"

function StatCard({
  title,
  value,
  href,
  icon: Icon,
  children,
}: {
  title: string
  value: number
  href: string
  icon: LucideIcon
  children: React.ReactNode
}) {
  return (
    <Card className="relative transition-colors hover:bg-accent/50">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            {/* The title link is stretched over the whole card. */}
            <Link
              href={href}
              className="text-sm font-medium text-muted-foreground after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </Link>
            <p className="mt-1 text-3xl font-bold">{number.format(value)}</p>
          </div>
          <div className="rounded-lg bg-secondary p-3">
            <Icon className="size-6" />
          </div>
        </div>
        <div className="text-sm text-muted-foreground">{children}</div>
      </CardContent>
    </Card>
  )
}

/** `expected` is the number of neighborhoods the figures should cover. */
function periodNote(
  { ngay, soKhuPho }: DashboardStats["danCu"],
  expected: number
) {
  if (ngay.length === 0) return "Chưa có số liệu"
  const period =
    ngay.length === 1
      ? `Số liệu ngày ${ngay[0]}`
      : "Số liệu mới nhất của từng khu phố"
  return soKhuPho < expected
    ? `${period} · ${soKhuPho}/${expected} khu phố có số liệu`
    : period
}

export function StatCards({
  stats,
  khuPho,
}: {
  stats: DashboardStats
  /** Selected neighborhoods; links keep them. */
  khuPho: KhuPho[]
}) {
  const { doiTuong, coSoAntt, danCu } = stats
  const href = (path: string, params: Record<string, string> = {}) => {
    const query = new URLSearchParams({
      ...(khuPho.length ? { khuPho: khuPho.join(",") } : {}),
      ...params,
    }).toString()
    return query ? `${path}?${query}` : path
  }

  return (
    <div className="grid gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <StatCard
        title="Đối tượng đang quản lý"
        value={doiTuong.total}
        href={href(DOI_TUONG_HREF)}
        icon={ShieldAlert}
      >
        <ul className="mb-3 flex flex-wrap gap-2">
          {TINH_TRANG_DOI_TUONG.map((option) => (
            <li key={option.value}>
              <Link
                href={href(DOI_TUONG_HREF, { tinhTrang: option.value })}
                className="relative z-10"
              >
                <Badge variant="outline" className={option.className}>
                  {option.label}:{" "}
                  {number.format(doiTuong.byTinhTrang[option.value])}
                </Badge>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="space-y-1">
          {LOAI_DOI_TUONG.map((loai) => (
            <li key={loai.value}>
              <Link
                href={href(DOI_TUONG_HREF, { loai: loai.value })}
                className="relative z-10 flex justify-between gap-2 hover:text-foreground hover:underline"
              >
                <span>{loai.label}</span>
                <span className="font-medium text-foreground">
                  {number.format(doiTuong.byLoai[loai.value])}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </StatCard>
      <StatCard
        title="Cơ sở kinh doanh có điều kiện ANTT"
        value={coSoAntt.total}
        href={href("/co-so-kinh-doanh", {
          loaiHinh: "co_dkantt",
          trangThai: "dang_hoat_dong",
        })}
        icon={Store}
      >
        Đang hoạt động
      </StatCard>
      <StatCard
        title="Tổng số hộ"
        value={danCu.soHo}
        href={href("/dan-cu", { ngay: "moi-nhat" })}
        icon={House}
      >
        {periodNote(danCu, khuPho.length || KHU_PHO.length)}
      </StatCard>
      <StatCard
        title="Tổng số nhân khẩu"
        value={danCu.soNhanKhau}
        href={href("/dan-cu", { ngay: "moi-nhat" })}
        icon={Users}
      >
        Thường trú {number.format(danCu.soThuongTru)} · Tạm trú{" "}
        {number.format(danCu.soTamTru)}
      </StatCard>
    </div>
  )
}
