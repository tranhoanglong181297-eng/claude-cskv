import { excel } from "../handlers"

// POST /api/dia-diem-nguoi-nuoc-ngoai/export — Excel file of the listed records
export const POST = excel.exportRecords
