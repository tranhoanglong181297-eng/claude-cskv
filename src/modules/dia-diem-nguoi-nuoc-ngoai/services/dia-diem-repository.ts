// SERVER ONLY — used by src/app/api/dia-diem-nguoi-nuoc-ngoai/**.
import { createRepository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"

import { coordinatesFromLink } from "./dia-diem-maps-link"
import { diaDiemMockData } from "./dia-diem-mock-data"
import type { DiaDiem } from "./types/dia-diem-types"

export const DIA_DIEM_COLLECTION = "dia_diem_nguoi_nuoc_ngoai"

const repository = withKhuPho(
  createRepository<DiaDiem>({
    collection: DIA_DIEM_COLLECTION,
    mockData: () => structuredClone(diaDiemMockData),
  })
)

/**
 * Records saved with a Google Maps link (`linkMaps`) get the coordinates of
 * that link as their location, so nothing is lost before the migration has
 * run. A record that has been saved since (viDo is null or a number) is left
 * as it is, so that clearing the location sticks.
 */
function withLocation(record: DiaDiem): DiaDiem {
  const { linkMaps, ...rest } = record as DiaDiem & { linkMaps?: string }
  if (record.viDo !== undefined || !linkMaps) return rest
  const point = coordinatesFromLink(linkMaps)
  return point ? { ...rest, viDo: point.lat, kinhDo: point.lng } : rest
}

const withCurrentShape: typeof repository = {
  ...repository,
  list: async (options) => (await repository.list(options)).map(withLocation),
  getById: async (id) => {
    const record = await repository.getById(id)
    return record ? withLocation(record) : null
  },
}

// Outermost, so that changes are detected against the current record shape.
export const diaDiemRepository = withUpdatedAt(withCurrentShape)

/** Another place that already uses this citizen ID (never matches ""). */
export async function findCccdDuplicate(
  soCccd: string | undefined,
  ignoreId?: string
): Promise<DiaDiem | undefined> {
  if (!soCccd) return undefined
  return (await diaDiemRepository.list()).find(
    (record) => record.id !== ignoreId && record.soCccd === soCccd
  )
}
