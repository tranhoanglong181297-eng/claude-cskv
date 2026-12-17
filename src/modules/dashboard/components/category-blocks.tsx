"use client"

import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { khuPhoLabel, type KhuPho } from "@/config/khu-pho"
import { formatDate, formatNumber } from "@/lib/format"
import { UNCLASSIFIED } from "@/lib/record-types"
import { updatedAtLabel } from "@/lib/updated-at"
import { TINH_TRANG_DOI_TUONG } from "@/modules/doi-tuong/services/types/doi-tuong-types"

import type { CategoryBlock, DashboardStats } from "../services/dashboard-stats"
import { CATEGORY_COLORS } from "./chart-colors"
import { CO_SO_HREF, DOI_TUONG_HREF, listHref } from "./links"

type Color = { light: string; dark: string }

const NEUTRAL: Color = { light: "#8a8a8a", dark: "#9a9a9a" }

/** Types beyond the palette, and "unclassified", are grey. */
const colorOf = (key: string, index: number): Color =>
  (key === UNCLASSIFIED ? undefined : CATEGORY_COLORS[index]) ?? NEUTRAL

// Above the stretched title link, so that each figure has its own target.
const ROW_LINK =
  "relative z-10 flex justify-between gap-2 rounded-sm hover:text-foreground hover:underline"

function Block({
  block,
  unit,
  href,
  color,
  asOf,
  breakdown,
  khuPhoHref,
}: {
  block: CategoryBlock
  unit: string
  href: string
  color: Color
  asOf: string
  breakdown: React.ReactNode
  khuPhoHref: (khuPho: KhuPho) => string
}) {
  const { label: title, total, updatedAt, byKhuPho } = block
  return (
    <Card className="relative transition-colors hover:bg-accent/50">
      <CardContent className="flex h-full flex-col gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-sm bg-(--light) dark:bg-(--dark)"
              style={
                {
                  "--light": color.light,
                  "--dark": color.dark,
                } as React.CSSProperties
              }
            />
            {/* The title link is stretched over the whole card. */}
            <h3 className="text-sm font-medium">
              <Link
                href={href}
                className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {title}
              </Link>
            </h3>
          </div>
          <p className="mt-1">
            <span className="text-3xl font-bold">{formatNumber(total)}</span>{" "}
            <span className="text-sm text-muted-foreground">{unit}</span>
          </p>
        </div>

        {breakdown}

        <div className="text-sm text-muted-foreground">
          <p className="mb-1 font-medium text-foreground">Theo khu phố</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5">
            {byKhuPho.map((item) => (
              <li key={item.khuPho}>
                <Link href={khuPhoHref(item.khuPho)} className={ROW_LINK}>
                  <span>{khuPhoLabel(item.khuPho)}</span>
                  <span className="text-foreground tabular-nums">
                    {formatNumber(item.count)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-auto border-t pt-2 text-xs text-muted-foreground">
          Số liệu tính đến {formatDate(asOf)}
          {updatedAt
            ? ` · Hồ sơ sửa gần nhất ${updatedAtLabel({ updatedAt })}`
            : total === 0
              ? " · Chưa có hồ sơ"
              : ""}
        </p>
      </CardContent>
    </Card>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-3 @7xl/main:grid-cols-4">
        {children}
      </div>
    </section>
  )
}

type Props = {
  stats: DashboardStats
  asOf: string
  /** Selected neighborhoods; links keep them. */
  khuPho: KhuPho[]
}

export function DoiTuongBlocks({ stats, asOf, khuPho }: Props) {
  const { blocks, total } = stats.doiTuong

  return (
    <Section
      title="Thống kê từng loại đối tượng"
      description={`Tổng cộng ${formatNumber(total)} đối tượng. Bấm vào một khối để xem danh sách.`}
    >
      {blocks.map((block, index) => {
        const href = (scope = khuPho, params: Record<string, string> = {}) =>
          listHref(DOI_TUONG_HREF, scope, { loai: block.key, ...params })
        return (
          <Block
            key={block.key}
            block={block}
            unit="đối tượng"
            href={href()}
            color={colorOf(block.key, index)}
            asOf={asOf}
            khuPhoHref={(value) => href([value])}
            breakdown={
              <ul className="flex flex-wrap gap-2">
                {block.byStatus.map((status) => {
                  const option = TINH_TRANG_DOI_TUONG.find(
                    (o) => o.value === status.value
                  )
                  const badge = (
                    <Badge variant="outline" className={option?.className}>
                      {status.label}: {formatNumber(status.count)}
                    </Badge>
                  )
                  return (
                    <li key={status.value}>
                      {option ? (
                        <Link
                          href={href(khuPho, { tinhTrang: status.value })}
                          className="relative z-10"
                        >
                          {badge}
                        </Link>
                      ) : (
                        badge
                      )}
                    </li>
                  )
                })}
              </ul>
            }
          />
        )
      })}
    </Section>
  )
}

export function CoSoBlocks({ stats, asOf, khuPho }: Props) {
  const { blocks, total } = stats.coSo
  const counted = blocks.reduce((sum, block) => sum + block.total, 0)
  const extra = counted - total

  return (
    <Section
      title="Thống kê từng loại hình cơ sở kinh doanh và nhà cho thuê"
      description={`Tổng cộng ${formatNumber(total)} cơ sở (mọi trạng thái). Cộng các khối là ${formatNumber(counted)}${extra > 0 ? `, nhiều hơn ${formatNumber(extra)} vì cơ sở đa ngành nghề được tính ở từng ngành` : ""}. Chưa có dữ liệu số phòng và người đang thuê.`}
    >
      {blocks.map((block, index) => {
        const filter: Record<string, string> =
          block.group === "loaiHinh"
            ? { loaiHinh: block.key }
            : // "Unclassified" may include records without any business form.
              block.key === UNCLASSIFIED
              ? { loaiNganhAntt: block.key }
              : { loaiHinh: "co_dkantt", loaiNganhAntt: block.key }
        const href = (scope = khuPho, params: Record<string, string> = {}) =>
          listHref(CO_SO_HREF, scope, { ...filter, ...params })
        return (
          <Block
            key={`${block.group}-${block.key}`}
            block={block}
            unit={block.key === "nha_nguyen_can" ? "nhà" : "cơ sở"}
            href={href()}
            color={colorOf(block.key, index)}
            asOf={asOf}
            khuPhoHref={(value) => href([value])}
            breakdown={
              <ul className="space-y-0.5 text-sm text-muted-foreground">
                {block.byStatus.map((status) => {
                  const row = (
                    <>
                      <span>{status.label}</span>
                      <span className="font-medium text-foreground tabular-nums">
                        {formatNumber(status.count)}
                      </span>
                    </>
                  )
                  return (
                    <li key={status.value}>
                      {status.value ? (
                        <Link
                          href={href(khuPho, { trangThai: status.value })}
                          className={ROW_LINK}
                        >
                          {row}
                        </Link>
                      ) : (
                        <span className="flex justify-between gap-2">{row}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            }
          />
        )
      })}
    </Section>
  )
}
