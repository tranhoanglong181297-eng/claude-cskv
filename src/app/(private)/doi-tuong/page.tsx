import { KHU_PHO } from "@/config/khu-pho"
import { toColumnFilters, type SearchParams } from "@/lib/search-params"
import { DoiTuongView } from "@/modules/doi-tuong/components/doi-tuong-view"
import {
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

export const metadata = { title: "Đối tượng" }

export default async function DoiTuongPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const filters = toColumnFilters(await searchParams, {
    khuPho: KHU_PHO,
    loai: LOAI_DOI_TUONG,
    tinhTrang: TINH_TRANG_DOI_TUONG,
  })

  // The key resets the table when only the query string changes.
  return (
    <DoiTuongView key={JSON.stringify(filters)} initialFilters={filters} />
  )
}
