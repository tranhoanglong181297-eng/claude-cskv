import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { HALF_LOCATION_ERROR, hasHalfLocation } from "@/lib/coordinates"
import { resolveImage } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-image-repository"
import {
  diaDiemRepository,
  findCccdDuplicate,
} from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-repository"
import {
  diaDiemCreateSchema,
  diaDiemInputSchema,
  withoutPersonalData,
} from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/types/dia-diem-types"
import { duplicateCccd } from "./confirm"

// GET /api/dia-diem-nguoi-nuoc-ngoai — list (any signed-in user; CCCD for admins only)
export const GET = withAuth(async (_request, { user }) => {
  const records = await diaDiemRepository.list()
  return ok(hasAdminAccess(user) ? records : records.map(withoutPersonalData))
})

// POST — create (any signed-in user). A CCCD already in use asks for confirmation.
export const POST = withAuth(async (request, { actor, user }) => {
  const parsed = await parseBody(request, diaDiemCreateSchema)
  if ("response" in parsed) return parsed.response
  const { overwrite, ...body } = parsed.data
  const isAdmin = hasAdminAccess(user)
  // Only admins handle the CCCD.
  if (!isAdmin) body.soCccd = ""

  if (hasHalfLocation(body)) {
    return fail("Dữ liệu không hợp lệ", 400, { viTri: [HALF_LOCATION_ERROR] })
  }

  const input = diaDiemInputSchema.parse(body)
  const duplicate = await findCccdDuplicate(input.soCccd)
  if (duplicate && !overwrite) return duplicateCccd(duplicate)

  const image = await resolveImage(input.hinhAnh, null)
  if ("response" in image) return image.response

  const record = await image.commit(() =>
    diaDiemRepository.create({ ...input, hinhAnh: image.id }, actor)
  )
  return ok(
    isAdmin ? record : withoutPersonalData(record),
    "Đã thêm địa điểm người nước ngoài",
    201
  )
})
