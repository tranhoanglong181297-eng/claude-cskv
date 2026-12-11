import { ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { coSoRepository } from "@/modules/co-so-kinh-doanh/services/co-so-repository"
import { coSoInputSchema } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"

// GET /api/co-so-kinh-doanh — list (any signed-in user)
export const GET = withAuth(async () => ok(await coSoRepository.list()))

// POST /api/co-so-kinh-doanh — create (any signed-in user)
export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, coSoInputSchema)
  if ("response" in parsed) return parsed.response

  const record = await coSoRepository.create(parsed.data, actor)
  return ok(record, "Đã thêm cơ sở kinh doanh", 201)
})
