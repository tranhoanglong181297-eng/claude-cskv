// SERVER ONLY — used by src/app/api/nghi-van/**.
import { createRepository } from "@/lib/firebase/repository"
import { withAuthorNames } from "@/lib/firebase/with-author-names"
import { withKhuPho } from "@/lib/firebase/with-khu-pho"
import { withUpdatedAt } from "@/lib/firebase/with-updated-at"

import { nghiVanMockData } from "./nghi-van-mock-data"
import type { NghiVan } from "./types/nghi-van-types"

export const NGHI_VAN_COLLECTION = "nghi_van"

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
