import { notFound, ok, parseBody, validate, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { resolveImage } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-image-repository"
import {
  diaDiemRepository,
  findCccdDuplicate,
} from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/dia-diem-repository"
import {
  diaDiemInputSchema,
  diaDiemUpdateSchema,
  withoutPersonalData,
} from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/types/dia-diem-types"
import { duplicateCccd } from "../confirm"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy địa điểm người nước ngoài"

// GET /api/dia-diem-nguoi-nuoc-ngoai/:id
export const GET = withAuth<Params>(async (_request, { params, user }) => {
  const record = await diaDiemRepository.getById(params.id)
  if (!record) return notFound(NOT_FOUND)
  return ok(hasAdminAccess(user) ? record : withoutPersonalData(record))
})

// PATCH /api/dia-diem-nguoi-nuoc-ngoai/:id
export const PATCH = withAuth<Params>(
  async (request, { params, actor, user }) => {
    const parsed = await parseBody(request, diaDiemUpdateSchema)
    if ("response" in parsed) return parsed.response
    const { overwrite, ...patch } = parsed.data
    // Only admins handle the CCCD; for others the saved value is kept.
    const isAdmin = hasAdminAccess(user)
    if (!isAdmin) delete patch.soCccd

    const existing = await diaDiemRepository.getById(params.id)
    if (!existing) return notFound(NOT_FOUND)

    // Validate the record as it will look after the update.
    const merged = validate({ ...existing, ...patch }, diaDiemInputSchema)
    if ("response" in merged) return merged.response

    // Only ask when the CCCD is being changed to one already in use.
    if (merged.data.soCccd !== (existing.soCccd ?? "") && !overwrite) {
      const duplicate = await findCccdDuplicate(merged.data.soCccd, params.id)
      if (duplicate) return duplicateCccd(duplicate)
    }

    const image = await resolveImage(merged.data.hinhAnh, existing.hinhAnh)
    if ("response" in image) return image.response

    const record = await image.commit(() =>
      diaDiemRepository.update(
        params.id,
        { ...merged.data, hinhAnh: image.id },
        actor
      )
    )
    return record
      ? ok(
          isAdmin ? record : withoutPersonalData(record),
          "Đã cập nhật địa điểm người nước ngoài"
        )
      : notFound(NOT_FOUND)
  }
)

// DELETE — soft delete (admins only)
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await diaDiemRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa địa điểm người nước ngoài")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa địa điểm người nước ngoài",
  }
)
