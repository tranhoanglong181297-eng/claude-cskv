import { createRecordService } from "@/lib/api/record-service"

import type { DiaDiem, DiaDiemInput } from "./types/dia-diem-types"

export const diaDiemService = createRecordService<DiaDiem, DiaDiemInput>(
  "/api/dia-diem-nguoi-nuoc-ngoai"
)
