import { excel } from "../handlers"

// GET /api/ban-dieu-hanh/import — template; POST — import
export const GET = excel.template
export const POST = excel.importRecords
