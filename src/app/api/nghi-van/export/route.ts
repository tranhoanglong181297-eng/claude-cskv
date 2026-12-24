import { excel } from "../handlers"

// POST /api/nghi-van/export — Excel file of the listed records
export const POST = excel.exportRecords
