import { excel } from "../handlers"

// GET /api/doi-tuong/import — template; POST — import
export const GET = excel.template
export const POST = excel.importRecords
