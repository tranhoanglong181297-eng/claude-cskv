import { KHU_PHO } from "@/config/khu-pho"
import { toColumnFilters, type SearchParams } from "@/lib/search-params"
import { DanCuView } from "@/modules/dan-cu/components/dan-cu-view"
import { LATEST_PERIOD } from "@/modules/dan-cu/services/dan-cu-periods"

export const metadata = { title: "Dân cư" }

export default async function DanCuPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const { ngay } = params

  // Without ?ngay the newest figures are shown; ?ngay=tat-ca shows every date.
  const date =
    typeof ngay === "string" && /^\d{4}-\d{2}-\d{2}$|^tat-ca$/.test(ngay)
      ? ngay
      : LATEST_PERIOD
  const filters = [
    ...toColumnFilters(params, { khuPho: KHU_PHO }),
    ...(date === "tat-ca" ? [] : [{ id: "ngayCapNhat", value: date }]),
  ]

  // The key resets the table when only the query string changes.
  return <DanCuView key={JSON.stringify(filters)} initialFilters={filters} />
}
