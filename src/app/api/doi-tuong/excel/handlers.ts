import { createSectionExcelHandlers } from "@/lib/excel/section-handlers"
import { doiTuongSectionSheet } from "@/modules/doi-tuong/services/doi-tuong-excel"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

export const sectionExcel = createSectionExcelHandlers(
  doiTuongSectionSheet,
  doiTuongRepository
)
