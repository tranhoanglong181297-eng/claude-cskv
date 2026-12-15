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
  const { ky } = params

  // Without ?ky the newest figures are shown; ?ky=tat-ca shows every period.
  const period =
    typeof ky === "string" && /^([1-9]|1[0-2])\/\d{4}$|^tat-ca$/.test(ky)
      ? ky
      : LATEST_PERIOD
  const filters = [
    ...toColumnFilters(params, { khuPho: KHU_PHO }),
    ...(period === "tat-ca" ? [] : [{ id: "ky", value: period }]),
  ]

  // The key resets the table when only the query string changes.
  return <DanCuView key={JSON.stringify(filters)} initialFilters={filters} />
}
