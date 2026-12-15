import { createExcelHandlers } from "@/lib/excel/handlers"
import { doiTuongSheet } from "@/modules/doi-tuong/services/doi-tuong-excel"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

export const excel = createExcelHandlers(doiTuongSheet, doiTuongRepository)
