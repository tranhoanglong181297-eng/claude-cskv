import { sectionExcel } from "../handlers"

// GET /api/doi-tuong/excel/:section — template; POST — import
export const GET = sectionExcel.template
export const POST = sectionExcel.importRecords
