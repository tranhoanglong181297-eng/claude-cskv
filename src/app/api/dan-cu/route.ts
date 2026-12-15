import { notFound, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import {
  danCuRepository,
  findTodayRecord,
} from "@/modules/dan-cu/services/dan-cu-repository"
import { needsConfirm } from "./confirm"
import { todayInVietnam } from "@/modules/dan-cu/services/dan-cu-periods"
import { danCuCreateSchema } from "@/modules/dan-cu/services/types/dan-cu-types"

// GET /api/dan-cu — list (any signed-in user)
export const GET = withAuth(async () => ok(await danCuRepository.list()))

// POST /api/dan-cu — create (any signed-in user)
export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, danCuCreateSchema)
  if ("response" in parsed) return parsed.response

  const { overwrite, ...input } = parsed.data
  const data = { ...input, ngayCapNhat: todayInVietnam() }

  const today = await findTodayRecord(data.khuPho)
  if (today) {
    if (!overwrite) return needsConfirm()
    const updated = await danCuRepository.update(today.id, data, actor)
    return updated
      ? ok(updated, "Đã cập nhật số liệu hôm nay")
      : notFound("Không tìm thấy số liệu dân cư")
  }

  const record = await danCuRepository.create(data, actor)
  return ok(record, "Đã thêm số liệu dân cư", 201)
})
