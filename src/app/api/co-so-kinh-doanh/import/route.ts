import { excel } from "../handlers"

// GET /api/co-so-kinh-doanh/import — template; POST — import
export const GET = excel.template
export const POST = excel.importRecords
