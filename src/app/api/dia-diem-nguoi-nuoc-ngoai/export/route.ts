import { excel } from "../handlers"

// GET — the fields that can be exported
export const GET = excel.exportFields

// POST — Excel file of the chosen records and fields
export const POST = excel.exportRecords
