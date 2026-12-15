import { createExcelHandlers } from "@/lib/excel/handlers"
import { coSoSheet } from "@/modules/co-so-kinh-doanh/services/co-so-excel"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"

export const excel = createExcelHandlers(coSoSheet, coSoRepository)
