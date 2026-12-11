import { createRecordService } from "@/lib/api/record-service"

import type { DanCu, DanCuInput } from "./types/dan-cu-types"

export const danCuService = createRecordService<DanCu, DanCuInput>("/api/dan-cu")
