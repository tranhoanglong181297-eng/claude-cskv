import { createExcelHandlers } from "@/lib/excel/handlers"
import { diaDiemSheet } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-excel"
import { diaDiemRepository } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-repository"

export const excel = createExcelHandlers(diaDiemSheet, diaDiemRepository)
