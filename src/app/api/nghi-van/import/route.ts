import { excel } from "../handlers"

// GET /api/nghi-van/import — template; POST — import
export const GET = excel.template
export const POST = excel.importRecords
