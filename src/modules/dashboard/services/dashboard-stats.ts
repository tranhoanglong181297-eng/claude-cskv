// Pure aggregation: no I/O, so it can be checked against any data set.
import type { CoSo } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import { LOAI_NGANH_ANTT } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import { latestPerGroup } from "@/modules/dan-cu/services/dan-cu-periods"
import type { DanCu } from "@/modules/dan-cu/services/types/dan-cu-types"
import type {
  DoiTuong,
  LoaiDoiTuong,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

export type CountByLoai = Record<LoaiDoiTuong, number>

export type DashboardStats = {
  doiTuong: {
    total: number
    byLoai: CountByLoai
    byToDanPho: ({ toDanPho: number } & CountByLoai)[]
  }
  coSoAntt: {
    total: number
    /** Fixed order of LOAI_NGANH_ANTT, including zero counts. */
    byLoai: { loai: string; count: number }[]
  }
  danCu: {
    soTo: number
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
  // Only persons currently managed. A person listed under two types counts
  // once per type.
  const managed = doiTuong.filter((r) => r.tinhTrang === "dang_quan_ly")
  const byLoai = emptyCount()
  const groups = new Map<number, CountByLoai>()
  for (const record of managed) {
    byLoai[record.loai] += 1
    const group = groups.get(record.toDanPho) ?? emptyCount()
    group[record.loai] += 1
    groups.set(record.toDanPho, group)
  }

  const conditional = coSo.filter(
    (r) => r.coDieuKienAntt && r.trangThai === "dang_hoat_dong"
  )

  const latest = latestPerGroup(danCu)
  const sum = (pick: (r: DanCu) => number) =>
    latest.reduce((total, record) => total + pick(record), 0)
  const soThuongTru = sum((r) => r.soThuongTru)
  const soTamTru = sum((r) => r.soTamTru)

  return {
    doiTuong: {
      total: managed.length,
      byLoai,
      byToDanPho: [...groups]
        .sort(([a], [b]) => a - b)
        .map(([toDanPho, counts]) => ({ toDanPho, ...counts })),
    },
    coSoAntt: {
      total: conditional.length,
      byLoai: LOAI_NGANH_ANTT.map(({ value }) => ({
        loai: value,
        count: conditional.filter((r) => r.loaiNganhAntt === value).length,
      })),
    },
    danCu: {
      soTo: latest.length,
      soHo: sum((r) => r.soHo),
      soThuongTru,
      soTamTru,
      soNhanKhau: soThuongTru + soTamTru,
    },
  }
}
