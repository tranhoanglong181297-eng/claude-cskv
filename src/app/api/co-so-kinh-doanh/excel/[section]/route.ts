import { sectionExcel } from "../handlers"

// GET /api/co-so-kinh-doanh/excel/:section — template; POST — import
export const GET = sectionExcel.template
export const POST = sectionExcel.importRecords
