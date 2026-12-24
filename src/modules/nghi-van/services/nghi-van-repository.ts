// SERVER ONLY — used by src/app/api/nghi-van/**.
import { createRepository, type Repository } from "@/lib/firebase/repository"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"

import { nghiVanMockData } from "./nghi-van-mock-data"
import type { NghiVan } from "./types/nghi-van-types"

export const NGHI_VAN_COLLECTION = "nghi_van"

/**
 * Stores who created and last changed an entry. It sits below withUpdatedAt,
 * so a save that changes nothing does not replace the last editor.
 */
function withAuthorNames(
  repository: Repository<NghiVan>
): Repository<NghiVan> {
  return {
    ...repository,
    create: (data, actor) => {
      const name = actor.email ?? actor.uid
      return repository.create(
        { ...data, nguoiTao: name, nguoiCapNhat: name },
        actor
      )
    },
    createMany: (items, actor) => {
      const name = actor.email ?? actor.uid
      return repository.createMany(
        items.map((item) => ({ ...item, nguoiTao: name, nguoiCapNhat: name })),
        actor
      )
    },
    update: (id, patch, actor) =>
      repository.update(
        id,
        { ...patch, nguoiCapNhat: actor.email ?? actor.uid },
        actor
      ),
  }
}

export const nghiVanRepository = withUpdatedAt(
  withAuthorNames(
    withKhuPho(
      createRepository<NghiVan>({
        collection: NGHI_VAN_COLLECTION,
        mockData: () => structuredClone(nghiVanMockData),
      })
    )
  )
)
