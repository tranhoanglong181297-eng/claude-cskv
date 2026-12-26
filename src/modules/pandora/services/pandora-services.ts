import { api } from "@/lib/api/client"
import { createRecordService } from "@/lib/api/record-service"

import type { Pandora, PandoraInput, QuyetDinh } from "./types/pandora-types"

export const pandoraService = createRecordService<Pandora, PandoraInput>(
  "/api/pandora"
)

/** Approve, extend or close a case profile (approvers only). */
export const decidePandora = (id: string, decision: QuyetDinh) =>
  api.post<Pandora>(`/api/pandora/${id}/quyet-dinh`, decision)
