import { excel } from "../handlers"

// POST /api/co-so-kinh-doanh/export — Excel file of the listed records
export const POST = excel.exportRecords
