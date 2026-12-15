import { excel } from "../handlers"

// POST /api/doi-tuong/export — Excel file of the listed records
export const POST = excel.exportRecords
