import { createExcelHandlersFor } from "@/lib/excel/handlers"
import { requireUnlock } from "@/modules/ca-nhan/services/ca-nhan-access"
import { thongTinSheet } from "@/modules/ca-nhan/services/ca-nhan-excel"
import { thongTinOf } from "@/modules/ca-nhan/services/ca-nhan-repositories"

const excel = createExcelHandlersFor(
  async (actor) => ({
    spec: thongTinSheet,
    repository: thongTinOf(actor.uid),
  }),
  { guard: requireUnlock }
)

// GET — the fields that can be exported
export const GET = excel.exportFields

// POST — Excel file with the chosen fields
export const POST = excel.exportRecords
