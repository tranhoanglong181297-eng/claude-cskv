// SERVER ONLY — used by src/app/api/doi-tuong/** and dashboard stats.
import {
  createRepository,
  type Actor,
  type Repository,
} from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"
import { legacyYearToText } from "@/lib/partial-date"

import { doiTuongMockData } from "./doi-tuong-mock-data"
import { todayInVietnam } from "./management-expiry"
import {
  DIEN_QUAN_LY_KET_THUC,
  THI_HANH_AN_KET_THUC,
  criminalHistory,
  hasLoai,
  isEndedManagement,
  toDienQuanLyList,
  toLoaiList,
  type DienQuanLyValue,
  type DoiTuong,
  type DoiTuongInput,
} from "./types/doi-tuong-types"

export const DOI_TUONG_COLLECTION = "doi_tuong"

/** Records saved with one type ("ma_tuy") are read as a list (["ma_tuy"]). */
function withLoaiList(repository: Repository<DoiTuong>): Repository<DoiTuong> {
  const fill = (record: DoiTuong): DoiTuong => ({
    ...record,
    loai: (toLoaiList(record.loai) ?? []) as DoiTuong["loai"],
  })
  return {
    ...repository,
    list: async (options) => (await repository.list(options)).map(fill),
    getById: async (id) => {
      const record = await repository.getById(id)
      return record ? fill(record) : null
    },
  }
}

/**
 * Records saved with one "Diện quản lý" (and its dates in separate fields) are
 * read as a list of one entry, so old data keeps working before the migration
 * (scripts/migrations/doi-tuong-dien-quan-ly-to-list.mjs) has run.
 */
function withDienQuanLyList(
  repository: Repository<DoiTuong>
): Repository<DoiTuong> {
  const fill = (record: DoiTuong): DoiTuong => {
    const {
      dienQuanLyTuNgay: _from,
      dienQuanLyDenNgay: _to,
      soQuyetDinh: _decision,
      ...rest
    } = record as DoiTuong & Record<string, unknown>
    return { ...rest, dienQuanLy: toDienQuanLyList(record) } as DoiTuong
  }
  return {
    ...repository,
    list: async (options) => (await repository.list(options)).map(fill),
    getById: async (id) => {
      const record = await repository.getById(id)
      return record ? fill(record) : null
    },
  }
}

/**
 * Records saved when the field was a number (year of birth, 1990) are read as
 * text ("1990"), so old data keeps working without a migration.
 */
function withNamSinhText(
  repository: Repository<DoiTuong>
): Repository<DoiTuong> {
  const fill = (record: DoiTuong): DoiTuong => ({
    ...record,
    namSinh: legacyYearToText(record.namSinh) as DoiTuong["namSinh"],
  })
  return {
    ...repository,
    list: async (options) => (await repository.list(options)).map(fill),
    getById: async (id) => {
      const record = await repository.getById(id)
      return record ? fill(record) : null
    },
  }
}

/**
 * "Diện quản lý đã kết thúc" entries are written only by confirmManagementEnd.
 * Whatever a form, an API call or an Excel import sends for "tiền án, tiền
 * sự": entries of that type are ignored, and the saved ones are kept, so they
 * can be neither forged, overwritten nor deleted by an ordinary save.
 */
function withProtectedEndedManagement(
  repository: Repository<DoiTuong>
): Repository<DoiTuong> {
  const strip = <T extends { tienAnTienSu?: DoiTuong["tienAnTienSu"] }>(
    data: T
  ): T =>
    Array.isArray(data.tienAnTienSu)
      ? { ...data, tienAnTienSu: criminalHistory(data.tienAnTienSu) }
      : data
  return {
    ...repository,
    create: (data, actor) => repository.create(strip(data), actor),
    createMany: (items, actor) => repository.createMany(items.map(strip), actor),
    update: async (id, patch, actor) => {
      if (!Array.isArray(patch.tienAnTienSu)) return repository.update(id, patch, actor)
      const existing = await repository.getById(id)
      if (!existing) return null
      const kept = (existing.tienAnTienSu ?? []).filter(isEndedManagement)
      return repository.update(
        id,
        { ...patch, tienAnTienSu: [...criminalHistory(patch.tienAnTienSu), ...kept] },
        actor
      )
    },
  }
}

export const doiTuongRepository = withProtectedEndedManagement(
  withUpdatedAt(
    withNamSinhText(
      withDienQuanLyList(
        withLoaiList(
          withKhuPho(
            createRepository<DoiTuong>({
              collection: DOI_TUONG_COLLECTION,
              mockData: () => structuredClone(doiTuongMockData),
            })
          )
        )
      )
    )
  )
)

/** A refused confirmation; `status` is the HTTP status to answer with. */
export class ManagementEndError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 409
  ) {
    super(message)
    this.name = "ManagementEndError"
  }
}

/**
 * Confirm that one management category of a "Ma túy" subject has ended: its
 * data (category, from, to, decision number) moves into "tiền án, tiền sự" as
 * a "Diện quản lý đã kết thúc" entry and that category is removed from the
 * current list. The other categories and everything else are untouched, and
 * no entry is overwritten or removed.
 *
 * The checks run on the stored record inside one atomic update, so a second
 * confirmation of the same item (double click, two users) is refused.
 * `expectedDenNgay` must be the "Đến ngày" the user saw, so a period that was
 * renewed in the meantime is never ended by mistake. `category` may be left
 * out only when exactly one category has that "Đến ngày".
 * Returns null if the record does not exist.
 */
export async function confirmManagementEnd(
  id: string,
  expectedDenNgay: string,
  actor: Actor,
  by: { name?: string | null; email?: string | null },
  now: Date = new Date(),
  category?: DienQuanLyValue
): Promise<DoiTuong | null> {
  return doiTuongRepository.updateWith(
    id,
    (before) => {
      const entries = hasLoai(before, "ma_tuy") ? toDienQuanLyList(before) : []
      const matches = entries.filter(
        (entry) =>
          entry.denNgay &&
          (category ? entry.dienQuanLy === category : true)
      )
      if (matches.length === 0) {
        throw new ManagementEndError(
          "Đối tượng không còn diện quản lý cần xác nhận (có thể đã được xác nhận trước đó)",
          409
        )
      }
      const sameDate = matches.filter(
        (entry) => entry.denNgay === expectedDenNgay
      )
      if (sameDate.length === 0) {
        throw new ManagementEndError(
          "Thông tin diện quản lý đã thay đổi. Vui lòng tải lại trang",
          409
        )
      }
      if (sameDate.length > 1) {
        throw new ManagementEndError(
          "Có nhiều diện quản lý cùng ngày hết hạn. Vui lòng chọn diện quản lý cần xác nhận",
          400
        )
      }
      const ended = sameDate[0]
      if (todayInVietnam(now) < expectedDenNgay) {
        throw new ManagementEndError(
          "Chưa đến ngày hết thời hạn quản lý",
          400
        )
      }
      return {
        tienAnTienSu: [
          ...(before.tienAnTienSu ?? []),
          {
            loaiMuc: DIEN_QUAN_LY_KET_THUC,
            dienQuanLy: ended.dienQuanLy,
            tuNgay: ended.tuNgay ?? null,
            denNgay: expectedDenNgay,
            soQuyetDinh: ended.soQuyetDinh ?? null,
            xacNhanBoi: by.name?.trim() || by.email || actor.uid,
            xacNhanBoiEmail: by.email ?? null,
            xacNhanLuc: now.toISOString(),
          },
        ],
        dienQuanLy: entries.filter((entry) => entry !== ended),
      }
    },
    actor
  )
}

/**
 * Confirm that the community sentence ("Thi hành án cộng đồng") of a subject
 * has ended: offence, penalty, court, judgment number and period move into
 * "tiền án, tiền sự" as one entry and the current period is cleared. Same
 * guarantees as confirmManagementEnd (atomic, once, only from "Đến ngày").
 * Returns null if the record does not exist.
 */
export async function confirmCommunitySentenceEnd(
  id: string,
  expectedDenNgay: string,
  actor: Actor,
  by: { name?: string | null; email?: string | null },
  now: Date = new Date()
): Promise<DoiTuong | null> {
  return doiTuongRepository.updateWith(
    id,
    (before) => {
      if (!hasLoai(before, "thi_hanh_an_cong_dong") || !before.thadDenNgay) {
        throw new ManagementEndError(
          "Đối tượng không còn thời gian chấp hành cần xác nhận (có thể đã được xác nhận trước đó)",
          409
        )
      }
      if (before.thadDenNgay !== expectedDenNgay) {
        throw new ManagementEndError(
          "Thông tin thi hành án đã thay đổi. Vui lòng tải lại trang",
          409
        )
      }
      if (todayInVietnam(now) < before.thadDenNgay) {
        throw new ManagementEndError(
          "Chưa đến ngày chấp hành xong",
          400
        )
      }
      return {
        tienAnTienSu: [
          ...(before.tienAnTienSu ?? []),
          {
            loaiMuc: THI_HANH_AN_KET_THUC,
            toiDanh: before.thadToiDanh ?? null,
            hinhPhat: before.thadHinhPhat ?? null,
            tand: before.thadTand ?? null,
            soBanAn: before.thadSoBanAn ?? null,
            tuNgay: before.thadTuNgay ?? null,
            denNgay: before.thadDenNgay,
            xacNhanBoi: by.name?.trim() || by.email || actor.uid,
            xacNhanBoiEmail: by.email ?? null,
            xacNhanLuc: now.toISOString(),
          },
        ],
        thadToiDanh: null,
        thadHinhPhat: null,
        thadTand: null,
        thadSoBanAn: null,
        thadTuNgay: null,
        thadDenNgay: null,
      }
    },
    actor
  )
}

/**
 * True when another record already manages the same person (CCCD) under at
 * least one of the same types.
 */
export async function isAlreadyManaged(
  input: DoiTuongInput,
  ignoreId?: string
): Promise<boolean> {
  // Without a CCCD there is nothing to match the person on.
  if (!input.soCccd) return false
  const sameCccd = await doiTuongRepository.list({
    where: { soCccd: input.soCccd },
  })
  return sameCccd.some(
    (record) =>
      record.id !== ignoreId &&
      record.loai.some((type) => input.loai.includes(type))
  )
}

/** Remove the home location, for users who are not allowed to see it. */
export function withoutLocation(record: DoiTuong): DoiTuong {
  const copy = { ...record }
  delete copy.viDo
  delete copy.kinhDo
  return copy
}
