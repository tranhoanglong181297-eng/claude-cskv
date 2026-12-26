import {
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { requireUnlock } from "@/modules/pandora/services/pandora-access"
import { toClientRecords } from "@/modules/pandora/services/pandora-links"
import { pandoraRepository } from "@/modules/pandora/services/pandora-repository"
import {
  pandoraInputSchema,
  pandoraUpdateSchema,
} from "@/modules/pandora/services/types/pandora-types"

import { saveProfile } from "../save"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy hồ sơ"

// GET /api/pandora/:id (photos for admins only)
export const GET = withAuth<Params>(
  async (_request, { params, user }) => {
    const record = await pandoraRepository.getById(params.id)
    if (!record) return notFound(NOT_FOUND)
    const [result] = toClientRecords([record], user)
    return result ? ok(result) : notFound(NOT_FOUND)
  },
  { guard: requireUnlock }
)

// PATCH /api/pandora/:id (admins only)
export const PATCH = withAuth<Params>(
  async (request, { params, actor, user }) => {
    const parsed = await parseBody(request, pandoraUpdateSchema)
    if ("response" in parsed) return parsed.response

    const existing = await pandoraRepository.getById(params.id)
    if (!existing) return notFound(NOT_FOUND)

    // Validate the profile as it will look after the update.
    const merged = validate({ ...existing, ...parsed.data }, pandoraInputSchema)
    if ("response" in merged) return merged.response

    const saved = await saveProfile(merged.data, actor, existing)
    if ("response" in saved) return saved.response
    if (!saved.record) return notFound(NOT_FOUND)
    const [record] = toClientRecords([saved.record], user)
    return ok(record, "Đã cập nhật hồ sơ")
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được sửa hồ sơ",
  }
)

// DELETE /api/pandora/:id — soft delete (admins only).
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await pandoraRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa hồ sơ")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa hồ sơ",
  }
)
