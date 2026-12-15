import { excel } from "../handlers"

// GET /api/dan-cu/import — template; POST — import
export const GET = excel.template
export const POST = excel.importRecords
