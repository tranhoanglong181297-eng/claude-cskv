import { createRecordService } from "@/lib/api/record-service"

import type { NghiVan, NghiVanInput } from "./types/nghi-van-types"

export const nghiVanService = createRecordService<NghiVan, NghiVanInput>(
  "/api/nghi-van"
)
