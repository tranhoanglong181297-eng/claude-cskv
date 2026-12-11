import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import {
  danCuRepository,
  isPeriodTaken,
} from "@/modules/dan-cu/services/dan-cu-repository"
import { danCuInputSchema } from "@/modules/dan-cu/services/types/dan-cu-types"

// GET /api/dan-cu — list (any signed-in user)
export const GET = withAuth(async () => ok(await danCuRepository.list()))

// POST /api/dan-cu — create (any signed-in user)
export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, danCuInputSchema)
  if ("response" in parsed) return parsed.response

  if (await isPeriodTaken(parsed.data)) {
    return fail("Tổ dân phố này đã có số liệu của kỳ đã chọn", 409)
  }

  const record = await danCuRepository.create(parsed.data, actor)
  return ok(record, "Đã thêm số liệu dân cư", 201)
})
