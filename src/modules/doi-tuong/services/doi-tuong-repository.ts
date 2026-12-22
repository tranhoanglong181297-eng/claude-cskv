// SERVER ONLY — used by src/app/api/doi-tuong/** and dashboard stats.
import { createRepository, type Repository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"
import { legacyYearToText } from "@/lib/partial-date"

import { doiTuongMockData } from "./doi-tuong-mock-data"
import {
  toLoaiList,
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

export const doiTuongRepository = withUpdatedAt(
  withNamSinhText(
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
