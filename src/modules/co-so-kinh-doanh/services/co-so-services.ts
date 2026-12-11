import { createRecordService } from "@/lib/api/record-service"

import type { CoSo, CoSoInput } from "./types/co-so-types"

export const coSoService = createRecordService<CoSo, CoSoInput>(
  "/api/co-so-kinh-doanh"
)
