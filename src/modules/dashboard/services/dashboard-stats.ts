// Pure aggregation: no I/O, so it can be checked against any data set.
import { KHU_PHO, type KhuPho } from "@/config/khu-pho"
import type { CoSo } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import { LOAI_NGANH_ANTT } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import {
  latestPerKhuPho,
  dateLabel,
  tongHo,
  tongNhanKhau,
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
    /**
     * The figures add up the latest record of each neighborhood. These are the
     * distinct dates used (dd/MM/yyyy), newest first; empty without figures.
     */
    ngay: string[]
    /** Neighborhoods that have figures. */
    soKhuPho: number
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

/** One line of the neighborhood comparison table. */
export type ComparisonFigures = {
  doiTuong: number
  coSoAntt: number
  soHo: number
  soThuongTru: number
  soTamTru: number
  soNhanKhau: number
  ngay: string[]
}

export type DashboardData = {
  /** Figures of the selected neighborhoods, or of the whole ward. */
  stats: DashboardStats
  comparison: {
    rows: (ComparisonFigures & { khuPho: KhuPho })[]
    total: ComparisonFigures
  }
}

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

  const latest = latestPerKhuPho(danCu)
  const sum = (value: (record: DanCu) => number | null) =>
    latest.reduce((total, record) => total + (value(record) ?? 0), 0)
  const soThuongTru = sum((r) => r.soThuongTru)
  const soTamTru = sum((r) => r.soTamTru)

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
        // An establishment counts once per industry it has.
        count: conditional.filter((r) =>
          r.loaiNganhAntt?.includes(value)
        ).length,
      })),
    },
    danCu: {
      ngay: [
        ...new Set(
          [...latest]
            .sort((a, b) => b.ngayCapNhat.localeCompare(a.ngayCapNhat))
            .map(dateLabel)
        ),
      ],
      soKhuPho: latest.length,
      soHo: sum(tongHo),
      soThuongTru,
      soTamTru,
      soNhanKhau: sum(tongNhanKhau),
    },
  }
}

function toFigures({ doiTuong, coSoAntt, danCu }: DashboardStats) {
  const { soHo, soThuongTru, soTamTru, soNhanKhau, ngay } = danCu
  return {
    doiTuong: doiTuong.total,
    coSoAntt: coSoAntt.total,
    soHo,
    soThuongTru,
    soTamTru,
    soNhanKhau,
    ngay,
  }
}

export function computeDashboardData(
  doiTuong: DoiTuong[],
  coSo: CoSo[],
  danCu: DanCu[],
  /** None = the whole ward. */
  selected: KhuPho[] = []
): DashboardData {
  const statsOf = (scope: KhuPho[] = []) => {
    const inScope = (record: { khuPho: KhuPho }) =>
      scope.length === 0 || scope.includes(record.khuPho)
    return computeDashboardStats(
      doiTuong.filter(inScope),
      coSo.filter(inScope),
      danCu.filter(inScope)
    )
  }

  return {
    stats: statsOf(selected),
    comparison: {
      rows: KHU_PHO.map(({ value }) => ({
        khuPho: value,
        ...toFigures(statsOf([value])),
      })),
      // Computed from all records, not by adding up the rows.
      total: toFigures(statsOf()),
    },
  }
}
