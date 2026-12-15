import { parseKhuPhoList } from "@/config/khu-pho"
import { fail, ok, withAuth } from "@/lib/api/route-helpers"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"
import { danCuRepository } from "@/modules/dan-cu/services/dan-cu-repository"
import { computeDashboardData } from "@/modules/dashboard/services/dashboard-stats"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

// GET /api/dashboard/stats[?khuPho=a,b] — totals only, no personal data.
export const GET = withAuth(async (request) => {
  const { selected, unknown } = parseKhuPhoList(
    request.nextUrl.searchParams.getAll("khuPho")
  )
  if (unknown.length > 0) return fail("Khu phố không hợp lệ", 400)

  const [doiTuong, coSo, danCu] = await Promise.all([
    doiTuongRepository.list(),
    coSoRepository.list(),
    danCuRepository.list(),
  ])
  return ok(computeDashboardData(doiTuong, coSo, danCu, selected))
})
