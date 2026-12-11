import { ok, withAuth } from "@/lib/api/route-helpers"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"
import { danCuRepository } from "@/modules/dan-cu/services/dan-cu-repository"
import { computeDashboardStats } from "@/modules/dashboard/services/dashboard-stats"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

// GET /api/dashboard/stats — totals only, no personal data.
export const GET = withAuth(async () => {
  const [doiTuong, coSo, danCu] = await Promise.all([
    doiTuongRepository.list(),
    coSoRepository.list(),
    danCuRepository.list(),
  ])
  return ok(computeDashboardStats(doiTuong, coSo, danCu))
})
