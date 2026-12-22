import { createExcelHandlers } from "@/lib/excel/handlers"
import { banDieuHanhSheet } from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-excel"
import { banDieuHanhRepository } from "@/modules/ban-dieu-hanh/services/ban-dieu-hanh-repository"

export const excel = createExcelHandlers(
  banDieuHanhSheet,
  banDieuHanhRepository
)
