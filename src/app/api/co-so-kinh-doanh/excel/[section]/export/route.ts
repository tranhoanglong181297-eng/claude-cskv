import { sectionExcel } from "../../handlers"

// GET — the fields that can be exported
export const GET = sectionExcel.exportFields

// POST — Excel file of the chosen records and fields
export const POST = sectionExcel.exportRecords
