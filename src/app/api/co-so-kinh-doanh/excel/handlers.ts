import { createSectionExcelHandlers } from "@/lib/excel/section-handlers"
import { coSoSectionSheet } from "@/modules/co-so-kinh-doanh/services/co-so-excel"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"

export const sectionExcel = createSectionExcelHandlers(
  coSoSectionSheet,
  coSoRepository
)
