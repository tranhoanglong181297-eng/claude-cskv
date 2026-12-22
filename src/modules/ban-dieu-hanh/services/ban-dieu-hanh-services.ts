import { createRecordService } from "@/lib/api/record-service"

import type {
  BanDieuHanh,
  BanDieuHanhInput,
} from "./types/ban-dieu-hanh-types"

export const banDieuHanhService = createRecordService<
  BanDieuHanh,
  BanDieuHanhInput
>("/api/ban-dieu-hanh")
