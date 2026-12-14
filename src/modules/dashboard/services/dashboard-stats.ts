// Pure aggregation: no I/O, so it can be checked against any data set.
import type { CoSo } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import { LOAI_NGANH_ANTT } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import {
  latestRecord,
  periodLabel,
} from "@/modules/dan-cu/services/dan-cu-periods"
import type { DanCu } from "@/modules/dan-cu/services/types/dan-cu-types"
import type {
  DoiTuong,
  LoaiDoiTuong,
  TinhTrangDoiTuong,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

export type CountByLoai = Record<LoaiDoiTuong, number>

export type DashboardStats = {
  doiTuong: {
    total: number
    byLoai: CountByLoai
    byTinhTrang: Record<TinhTrangDoiTuong, number>
  }
  coSoAntt: {
    total: number
    /** Fixed order of LOAI_NGANH_ANTT, including zero counts. */
    byLoai: { loai: string; count: number }[]
  }
  danCu: {
    /** Latest period, e.g. "12/2026"; null when there are no figures. */
    ky: string | null
    soHo: number
    soThuongTru: number
    soTamTru: number
    soNhanKhau: number
  }
}

const emptyCount = (): CountByLoai => ({
  ma_tuy: 0,
  hinh_su: 0,
  kinh_te: 0,
  thi_hanh_an_cong_dong: 0,
})

export function computeDashboardStats(
  doiTuong: DoiTuong[],
  coSo: CoSo[],
  danCu: DanCu[]
): DashboardStats {
  // Every record is a managed subject. A person listed under two types counts
  // once per type.
  const byLoai = emptyCount()
  const byTinhTrang = { nguy_co_cao: 0, can_theo_doi: 0, nguy_co_thap: 0 }
  for (const record of doiTuong) {
    byLoai[record.loai] += 1
    byTinhTrang[record.tinhTrang] += 1
  }

  const conditional = coSo.filter(
    (r) => r.coDieuKienAntt && r.trangThai === "dang_hoat_dong"
  )

  const latest = latestRecord(danCu)
  const soThuongTru = latest?.soThuongTru ?? 0
  const soTamTru = latest?.soTamTru ?? 0

  return {
    doiTuong: {
      total: doiTuong.length,
      byLoai,
      byTinhTrang,
    },
    coSoAntt: {
      total: conditional.length,
      byLoai: LOAI_NGANH_ANTT.map(({ value }) => ({
        loai: value,
        count: conditional.filter((r) => r.loaiNganhAntt === value).length,
      })),
    },
    danCu: {
      ky: latest ? periodLabel(latest) : null,
      soHo: latest?.soHo ?? 0,
      soThuongTru,
      soTamTru,
      soNhanKhau: soThuongTru + soTamTru,
    },
  }
}
