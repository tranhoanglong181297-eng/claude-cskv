// Shared by the tables, detail dialogs (client) and Excel export (server).
import { formatDate } from "@/lib/format"
import { todayInVietnam } from "@/modules/dan-cu/services/dan-cu-periods"

/** `updatedAt` as dd/MM/yyyy in Vietnam time. */
export const updatedAtLabel = (record: { updatedAt?: string }) =>
  record.updatedAt
    ? formatDate(todayInVietnam(new Date(record.updatedAt)))
    : ""
