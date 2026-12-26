import {
  fail,
  notFound,
  ok,
  parseBody,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasPandoraApproverAccess } from "@/lib/auth/permissions"
import { requireUnlock } from "@/modules/pandora/services/pandora-access"
import { toClientRecords } from "@/modules/pandora/services/pandora-links"
import {
  DecisionError,
  decideProfile,
} from "@/modules/pandora/services/pandora-repository"
import { quyetDinhSchema } from "@/modules/pandora/services/types/pandora-types"

const MESSAGES = {
  duyet: "Đã phê duyệt hồ sơ",
  gia_han: "Đã gia hạn hồ sơ",
  dong: "Đã đóng hồ sơ",
}

// POST /api/pandora/:id/quyet-dinh — approve, extend or close a case profile
// (approvers only, never the creator)
export const POST = withAuth<{ id: string }>(
  async (request, { params, actor, user }) => {
    const parsed = await parseBody(request, quyetDinhSchema)
    if ("response" in parsed) return parsed.response

    try {
      const record = await decideProfile(params.id, parsed.data, actor)
      if (!record) return notFound("Không tìm thấy hồ sơ")
      const [result] = toClientRecords([record], user)
      return ok(result, MESSAGES[parsed.data.hanhDong])
    } catch (error) {
      if (error instanceof DecisionError) {
        return fail(
          error.message,
          error.status,
          error.field ? { [error.field]: [error.message] } : undefined
        )
      }
      throw error
    }
  },
  {
    authorize: hasPandoraApproverAccess,
    guard: requireUnlock,
    forbiddenMessage:
      "Chỉ người có vai trò “Người duyệt Pandora” mới được thực hiện",
  }
)
