import { createExcelHandlers } from "@/lib/excel/handlers"
import { requireUnlock } from "@/modules/nghi-van/services/nghi-van-access"
import { nghiVanSheet } from "@/modules/nghi-van/services/nghi-van-excel"
import { nghiVanRepository } from "@/modules/nghi-van/services/nghi-van-repository"

export const excel = createExcelHandlers(nghiVanSheet, nghiVanRepository, {
  guard: requireUnlock,
})
