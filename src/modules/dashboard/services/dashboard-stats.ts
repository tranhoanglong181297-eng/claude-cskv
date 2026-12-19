// Pure aggregation: no I/O, so it can be checked against any data set.
import { KHU_PHO, type KhuPho } from "@/config/khu-pho"
import {
  UNCLASSIFIED,
  doiTuongTypes,
  nganhTypes,
  typeOptions,
  type TypeOption,
} from "@/lib/record-types"
import type { CoSo } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import {
  LOAI_HINH_CO_SO,
  LOAI_NGANH_ANTT,
  TRANG_THAI_CO_SO,
} from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import {
  latestPerKhuPho,
  dateLabel,
  tongHo,
  todayInVietnam,
  tongNhanKhau,
} from "@/modules/dan-cu/services/dan-cu-periods"
import type { DanCu } from "@/modules/dan-cu/services/types/dan-cu-types"
import {
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  type DoiTuong,
  type LoaiDoiTuong,
  type TinhTrangDoiTuong,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

export type CountByLoai = Record<LoaiDoiTuong, number>

export type KhuPhoCount = { khuPho: KhuPho; count: number }

export type StatusCount = { value: string; label: string; count: number }

/** One subject category or business type, over all its records. */
export type CategoryBlock = {
  key: string
  label: string
  total: number
  /** Adds up to `total`. */
  byStatus: StatusCount[]
  /** Every neighborhood in scope, zeros included; adds up to `total`. */
  byKhuPho: KhuPhoCount[]
  /** Newest change among the counted records (ISO), when they have one. */
  updatedAt?: string
}

export type CoSoBlock = CategoryBlock & {
  /** An industry of the conditional businesses, or a business form. */
  group: "nganh" | "loaiHinh"
}

/** Types that get a block, taken from every record so none is missed. */
export type TypeLists = {
  doiTuong: TypeOption[]
  nganh: TypeOption[]
  loaiHinh: TypeOption[]
}

export type DashboardStats = {
  doiTuong: {
    total: number
    byLoai: CountByLoai
    byTinhTrang: Record<TinhTrangDoiTuong, number>
    blocks: CategoryBlock[]
  }
  /** Every business, whatever its type and status. */
  coSo: {
    total: number
    blocks: CoSoBlock[]
  }
  coSoAntt: {
    /** Active conditional businesses. */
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
  /** By block key. */
  doiTuongByType: Record<string, number>
  coSo: number
  coSoByType: Record<string, number>
  coSoAntt: number
  soHo: number
  soThuongTru: number
  soTamTru: number
  soNhanKhau: number
  ngay: string[]
}

export type DashboardData = {
  /** Day the figures were computed (yyyy-MM-dd, Vietnam time). */
  asOf: string
  /** Figures of the selected neighborhoods, or of the whole ward. */
  stats: DashboardStats
  comparison: {
    /** The blocks of the whole ward, as table columns. */
    types: {
      doiTuong: { key: string; label: string }[]
      coSo: { key: string; label: string }[]
    }
    rows: (ComparisonFigures & { khuPho: KhuPho })[]
    total: ComparisonFigures
  }
}

const countByKhuPho = (
  records: { khuPho: KhuPho }[],
  scope: KhuPho[]
): KhuPhoCount[] =>
  scope.map((khuPho) => ({
    khuPho,
    count: records.filter((r) => r.khuPho === khuPho).length,
  }))

const newestUpdate = (records: { updatedAt?: string }[]) =>
  records.reduce<string | undefined>(
    (newest, { updatedAt }) =>
      updatedAt && (!newest || updatedAt > newest) ? updatedAt : newest,
    undefined
  )

/** Known statuses, plus "unknown" only when a record has none of them. */
function countByStatus(
  options: readonly TypeOption[],
  values: (string | undefined)[]
): StatusCount[] {
  const counts = options.map(({ value, label }) => ({
    value,
    label,
    count: values.filter((v) => v === value).length,
  }))
  const rest = values.length - counts.reduce((sum, c) => sum + c.count, 0)
  return rest
    ? [...counts, { value: "", label: "Chưa rõ", count: rest }]
    : counts
}

function toBlock<T extends { khuPho: KhuPho; updatedAt?: string }>(
  { value, label }: TypeOption,
  records: T[],
  statuses: readonly TypeOption[],
  statusOf: (record: T) => string | undefined,
  scope: KhuPho[]
): CategoryBlock {
  return {
    key: value,
    label,
    total: records.length,
    byStatus: countByStatus(statuses, records.map(statusOf)),
    byKhuPho: countByKhuPho(records, scope),
    updatedAt: newestUpdate(records),
  }
}

export function typeLists(doiTuong: DoiTuong[], coSo: CoSo[]): TypeLists {
  return {
    doiTuong: typeOptions(LOAI_DOI_TUONG, doiTuong.flatMap(doiTuongTypes)),
    nganh: typeOptions(LOAI_NGANH_ANTT, coSo.flatMap(nganhTypes)),
    // Conditional businesses are shown by industry instead.
    loaiHinh: typeOptions(
      LOAI_HINH_CO_SO,
      coSo.map((r) => r.loaiHinh ?? "")
    ).filter(
      ({ value }) =>
        value && value !== "co_dkantt" && value !== UNCLASSIFIED
    ),
  }
}

export function computeDashboardStats(
  doiTuong: DoiTuong[],
  coSo: CoSo[],
  danCu: DanCu[],
  /** Neighborhoods the records were taken from. */
  scope: KhuPho[] = KHU_PHO.map((option) => option.value),
  types: TypeLists = typeLists(doiTuong, coSo)
): DashboardStats {
  // Every record is a distinct managed subject (the total). A subject with
  // several types counts once under each of its types.
  const byLoai = emptyCount()
  const byTinhTrang = { nguy_co_cao: 0, can_theo_doi: 0, nguy_co_thap: 0 }
  for (const record of doiTuong) {
    for (const type of new Set(record.loai)) byLoai[type] += 1
    byTinhTrang[record.tinhTrang] += 1
  }

  const conditional = coSo.filter(
    (r) => r.coDieuKienAntt && r.trangThai === "dang_hoat_dong"
  )

  const doiTuongBlocks = types.doiTuong.map((type) =>
    toBlock(
      type,
      doiTuong.filter((r) => doiTuongTypes(r).includes(type.value)),
      TINH_TRANG_DOI_TUONG,
      (r) => r.tinhTrang,
      scope
    )
  )
  const coSoBlock = (
    group: CoSoBlock["group"],
    type: TypeOption,
    records: CoSo[]
  ): CoSoBlock => ({
    group,
    ...toBlock(type, records, TRANG_THAI_CO_SO, (r) => r.trangThai, scope),
  })
  // A business counts once under each industry it has.
  const nganhBlocks = types.nganh.map((type) =>
    coSoBlock(
      "nganh",
      type,
      coSo.filter((r) => nganhTypes(r).includes(type.value))
    )
  )
  const loaiHinhBlocks = types.loaiHinh.map((type) =>
    coSoBlock(
      "loaiHinh",
      type,
      coSo.filter((r) => r.loaiHinh === type.value)
    )
  )
  // "Unclassified" goes last.
  const coSoBlocks = [
    ...nganhBlocks.filter((b) => b.key !== UNCLASSIFIED),
    ...loaiHinhBlocks,
    ...nganhBlocks.filter((b) => b.key === UNCLASSIFIED),
  ]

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
      blocks: doiTuongBlocks,
    },
    coSo: {
      total: coSo.length,
      blocks: coSoBlocks,
    },
    coSoAntt: {
      total: conditional.length,
      byLoai: LOAI_NGANH_ANTT.map(({ value }) => ({
        loai: value,
        // An establishment counts once per industry it has.
        count: conditional.filter((r) => r.loaiNganhAntt?.includes(value))
          .length,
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

const totalsByKey = (blocks: CategoryBlock[]) =>
  Object.fromEntries(blocks.map((b) => [b.key, b.total]))

function toFigures({ doiTuong, coSo, coSoAntt, danCu }: DashboardStats) {
  const { soHo, soThuongTru, soTamTru, soNhanKhau, ngay } = danCu
  return {
    doiTuong: doiTuong.total,
    doiTuongByType: totalsByKey(doiTuong.blocks),
    coSo: coSo.total,
    coSoByType: totalsByKey(coSo.blocks),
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
  selected: KhuPho[] = [],
  now = new Date()
): DashboardData {
  const types = typeLists(doiTuong, coSo)
  const statsOf = (scope: KhuPho[] = []) => {
    const inScope = (record: { khuPho: KhuPho }) =>
      scope.length === 0 || scope.includes(record.khuPho)
    return computeDashboardStats(
      doiTuong.filter(inScope),
      coSo.filter(inScope),
      danCu.filter(inScope),
      scope.length === 0 ? undefined : scope,
      types
    )
  }
  const ward = statsOf()
  const columns = (blocks: CategoryBlock[]) =>
    blocks.map(({ key, label }) => ({ key, label }))

  return {
    asOf: todayInVietnam(now),
    stats: statsOf(selected),
    comparison: {
      types: {
        doiTuong: columns(ward.doiTuong.blocks),
        coSo: columns(ward.coSo.blocks),
      },
      rows: KHU_PHO.map(({ value }) => ({
        khuPho: value,
        ...toFigures(statsOf([value])),
      })),
      // Computed from all records, not by adding up the rows.
      total: toFigures(ward),
    },
  }
}
