import { createRecordService } from "@/lib/api/record-service"

import type { DoiTuong, DoiTuongInput } from "./types/doi-tuong-types"

export const doiTuongService = createRecordService<DoiTuong, DoiTuongInput>(
  "/api/doi-tuong"
)
