import { forSection } from "../sections"

// /api/ca-nhan/:muc — the signed-in user's own records, while unlocked
export const GET = forSection("list")
export const POST = forSection("create")
