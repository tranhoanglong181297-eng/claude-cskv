import { excel } from "../handlers"

// POST /api/ban-dieu-hanh/export — Excel file of the listed records
export const POST = excel.exportRecords
