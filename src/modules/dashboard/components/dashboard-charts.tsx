"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { LOAI_NGANH_ANTT } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import { LOAI_DOI_TUONG } from "@/modules/doi-tuong/services/types/doi-tuong-types"

import type { DashboardStats } from "../services/dashboard-stats"
import { CATEGORY_COLORS } from "./chart-colors"

function toConfig(
  options: readonly { value: string; label: string }[]
): ChartConfig {
  return Object.fromEntries(
    options.map((option, index) => [
      option.value,
      { label: option.label, theme: CATEGORY_COLORS[index] },
    ])
  )
}

const doiTuongConfig = toConfig(LOAI_DOI_TUONG)
const anttConfig = toConfig(LOAI_NGANH_ANTT)

function ChartCard({
  title,
  description,
  isEmpty,
  className,
  children,
}: {
  title: string
  description: string
  isEmpty: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {isEmpty ? (
          <p className="py-10 text-center text-muted-foreground">
            Chưa có dữ liệu.
          </p>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  )
}

export function DashboardCharts({ stats }: { stats: DashboardStats }) {
  const { doiTuong, coSoAntt } = stats

  const byLoai = LOAI_DOI_TUONG.map((loai) => ({
    loai: loai.value,
    label: loai.label,
    count: doiTuong.byLoai[loai.value],
  }))
  const byGroup = doiTuong.byToDanPho.map((group) => ({
    ...group,
    label: `Tổ ${group.toDanPho}`,
  }))
  const slices = coSoAntt.byLoai.filter((slice) => slice.count > 0)

  return (
    <div className="grid gap-4 @4xl/main:grid-cols-2">
      <ChartCard
        title="Đối tượng theo loại"
        description="Đang quản lý"
        isEmpty={doiTuong.total === 0}
      >
        <ChartContainer config={doiTuongConfig} className="h-[280px] w-full">
          <BarChart data={byLoai} margin={{ top: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} interval={0} />
            <YAxis allowDecimals={false} width={30} />
            <ChartTooltip
              content={<ChartTooltipContent nameKey="loai" hideLabel />}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56}>
              {byLoai.map((item) => (
                <Cell key={item.loai} fill={`var(--color-${item.loai})`} />
              ))}
              <LabelList
                dataKey="count"
                position="top"
                className="fill-foreground"
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title="Cơ sở có điều kiện ANTT theo ngành nghề"
        description="Đang hoạt động"
        isEmpty={coSoAntt.total === 0}
      >
        <div className="flex flex-col items-center gap-4 @md/card:flex-row">
          <ChartContainer config={anttConfig} className="h-[240px] w-[240px]">
            <PieChart>
              <ChartTooltip
                content={<ChartTooltipContent nameKey="loai" hideLabel />}
              />
              <Pie
                data={slices}
                dataKey="count"
                nameKey="loai"
                innerRadius={60}
                outerRadius={105}
                stroke="var(--card)"
                strokeWidth={2}
              >
                {slices.map((slice) => (
                  <Cell key={slice.loai} fill={`var(--color-${slice.loai})`} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          {/* Legend with the figures, so colour is never the only cue. */}
          <ul className="w-full space-y-2 text-sm">
            {coSoAntt.byLoai.map((item, index) => (
              <li key={item.loai} className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-sm bg-(--light) dark:bg-(--dark)"
                  style={
                    {
                      "--light": CATEGORY_COLORS[index].light,
                      "--dark": CATEGORY_COLORS[index].dark,
                    } as React.CSSProperties
                  }
                />
                <span className="flex-1 text-muted-foreground">
                  {LOAI_NGANH_ANTT[index].label}
                </span>
                <span className="font-medium tabular-nums">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </ChartCard>

      <ChartCard
        title="Đối tượng theo tổ dân phố"
        description="Đang quản lý, chia theo loại"
        isEmpty={doiTuong.total === 0}
        className="@4xl/main:col-span-2"
      >
        <ChartContainer config={doiTuongConfig} className="h-[300px] w-full">
          <BarChart data={byGroup}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} />
            <YAxis allowDecimals={false} width={30} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {LOAI_DOI_TUONG.map((loai) => (
              <Bar
                key={loai.value}
                dataKey={loai.value}
                stackId="loai"
                fill={`var(--color-${loai.value})`}
                stroke="var(--card)"
                strokeWidth={2}
                maxBarSize={48}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </ChartCard>
    </div>
  )
}
