import { createExcelHandlers } from "@/lib/excel/handlers"
import { danCuSheet } from "@/modules/dan-cu/services/dan-cu-excel"
import { danCuRepository } from "@/modules/dan-cu/services/dan-cu-repository"

export const excel = createExcelHandlers(danCuSheet, danCuRepository)
