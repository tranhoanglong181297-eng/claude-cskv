import { ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { requireUnlock } from "@/modules/pandora/services/pandora-access"
import { toClientRecords } from "@/modules/pandora/services/pandora-links"
import { pandoraRepository } from "@/modules/pandora/services/pandora-repository"
import { pandoraInputSchema } from "@/modules/pandora/services/types/pandora-types"

import { saveProfile } from "./save"

// GET /api/pandora — list (any signed-in user; photos for admins only,
// locked case profiles only as a summary for admins and approvers)
export const GET = withAuth(
  async (_request, { user }) =>
    ok(toClientRecords(await pandoraRepository.list(), user)),
  { guard: requireUnlock }
)

// POST /api/pandora — create (admins only)
export const POST = withAuth(
  async (request, { actor, user }) => {
    const parsed = await parseBody(request, pandoraInputSchema)
    if ("response" in parsed) return parsed.response

    const saved = await saveProfile(parsed.data, actor)
    if ("response" in saved) return saved.response
    const [record] = toClientRecords([saved.record!], user)
    return ok(
      record,
      record.tinhTrang === "cho_duyet"
        ? "Đã thêm hồ sơ, đang chờ phê duyệt"
        : "Đã thêm hồ sơ",
      201
    )
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được thêm hồ sơ",
  }
)
