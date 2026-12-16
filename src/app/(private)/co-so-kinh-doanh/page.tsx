import { KHU_PHO } from "@/config/khu-pho"
import { toColumnFilters, type SearchParams } from "@/lib/search-params"
import { CoSoView } from "@/modules/co-so-kinh-doanh/components/co-so-view"
import {
  CO_QUAN_QUAN_LY,
  LOAI_HINH_CO_SO,
  LOAI_NGANH_ANTT,
  TINH_TRANG_GIAY_ANTT,
  TRANG_THAI_CO_SO,
} from "@/modules/co-so-kinh-doanh/services/types/co-so-types"

export const metadata = { title: "Cơ sở kinh doanh" }

export default async function CoSoKinhDoanhPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const filters = toColumnFilters(await searchParams, {
    khuPho: KHU_PHO,
    loaiHinh: LOAI_HINH_CO_SO,
    loaiNganhAntt: LOAI_NGANH_ANTT,
    coQuanQuanLy: CO_QUAN_QUAN_LY,
    tinhTrangGiayAntt: TINH_TRANG_GIAY_ANTT,
    trangThai: TRANG_THAI_CO_SO,
  })

  // The key resets the table when only the query string changes.
  return <CoSoView key={JSON.stringify(filters)} initialFilters={filters} />
}
