"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { MultiSelect } from "@/components/ui/multi-select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  KHU_PHO,
  WHOLE_WARD_LABEL,
  isKhuPho,
  khuPhoLabel,
  parseKhuPhoList,
  type KhuPho,
} from "@/config/khu-pho"
import { siteConfig } from "@/config/site"
import { api, getErrorMessage, type ApiResult } from "@/lib/api/client"
import { ALL_PARAM } from "@/lib/preferences/table-state"
import { usePreferenceStore } from "@/components/preferences/preferences-provider"

import type { DashboardData } from "../services/dashboard-stats"
import { CoSoBlocks, DoiTuongBlocks } from "./category-blocks"
import { DashboardCharts } from "./dashboard-charts"
import { KhuPhoTable } from "./khu-pho-table"
import { StatCards } from "./stat-cards"

function scopeName(khuPho: KhuPho[]) {
  if (khuPho.length === 0) return siteConfig.name
  if (khuPho.length === 1) return `khu phố ${khuPhoLabel(khuPho[0])}`
  if (khuPho.length === 2) {
    return `các khu phố ${khuPho.map(khuPhoLabel).join(", ")}`
  }
  return `${khuPho.length} khu phố đã chọn`
}

export function DashboardView() {
  const store = usePreferenceStore()
  const searchParams = useSearchParams()
  const [khuPho, setKhuPho] = useState<KhuPho[]>(() => {
    // ?khuPho= overrides the saved choice for this visit only.
    const param = searchParams.get("khuPho")
    if (param === ALL_PARAM) return []
    const fromUrl = parseKhuPhoList(param ?? undefined).selected
    if (fromUrl.length) return fromUrl
    const saved = store.get("page-dashboard-khu-pho")
    return Array.isArray(saved) ? saved.filter(isKhuPho) : []
  })
  // Keep the address bar in step with the selection.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (khuPho.length) url.searchParams.set("khuPho", khuPho.join(","))
    else if (url.searchParams.get("khuPho") !== ALL_PARAM) {
      url.searchParams.delete("khuPho")
    }
    window.history.replaceState(window.history.state, "", url)
  }, [khuPho])
  const query = khuPho.length ? `?khuPho=${khuPho.join(",")}` : ""
  const [loaded, setLoaded] = useState<{
    query: string
    result: ApiResult<DashboardData>
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Ignore a slow answer for a selection that has since changed.
    let stale = false
    api
      .get<DashboardData>(`/api/dashboard/stats${query}`)
      .then((result) => {
        if (stale) return
        setLoaded({ query, result })
        setError(null)
      })
      .catch((reason) => {
        if (!stale) setError(getErrorMessage(reason))
      })
    return () => {
      stale = true
    }
  }, [query])

  // Never show one selection's figures under another's name.
  const result = loaded && loaded.query === query ? loaded.result : null

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2 px-4 lg:px-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Tổng quan</h1>
            {result?.mode === "mock" ? (
              <Badge variant="outline">Đang dùng dữ liệu mẫu</Badge>
            ) : null}
          </div>
          <p className="text-muted-foreground">
            Số liệu hiện tại của {scopeName(khuPho)}.
          </p>
        </div>
        <MultiSelect
          options={KHU_PHO}
          value={khuPho}
          onChange={(value) => {
            const selected = value.filter(isKhuPho)
            setError(null)
            setKhuPho(selected)
            store.set("page-dashboard-khu-pho", selected)
          }}
          emptyLabel={WHOLE_WARD_LABEL}
          noun="khu phố"
          className="w-[220px]"
        />
      </div>

      <div className="@container/main space-y-4 px-4 lg:px-6">
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : result ? (
          <>
            <StatCards stats={result.data.stats} khuPho={khuPho} />
            <DashboardCharts stats={result.data.stats} />
            <DoiTuongBlocks
              stats={result.data.stats}
              asOf={result.data.asOf}
              khuPho={khuPho}
            />
            <CoSoBlocks
              stats={result.data.stats}
              asOf={result.data.asOf}
              khuPho={khuPho}
            />
            <KhuPhoTable
              comparison={result.data.comparison}
              selected={khuPho}
            />
          </>
        ) : (
          <div aria-busy="true" aria-label="Đang tải số liệu">
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </div>
    </>
  )
}
