"use client"

import { useEffect, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { siteConfig } from "@/config/site"
import { api, getErrorMessage, type ApiResult } from "@/lib/api/client"

import type { DashboardStats } from "../services/dashboard-stats"
import { DashboardCharts } from "./dashboard-charts"
import { StatCards } from "./stat-cards"

export function DashboardView() {
  const [result, setResult] = useState<ApiResult<DashboardStats> | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .get<DashboardStats>("/api/dashboard/stats")
      .then(setResult)
      .catch((reason) => setError(getErrorMessage(reason)))
  }, [])

  return (
    <>
      <div className="flex flex-col gap-2 px-4 lg:px-6">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Tổng quan</h1>
          {result?.mode === "mock" ? (
            <Badge variant="outline">Đang dùng dữ liệu mẫu</Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground">
          Số liệu hiện tại của {siteConfig.name}.
        </p>
      </div>

      <div className="@container/main space-y-4 px-4 lg:px-6">
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : result ? (
          <>
            <StatCards stats={result.data} />
            <DashboardCharts stats={result.data} />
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
