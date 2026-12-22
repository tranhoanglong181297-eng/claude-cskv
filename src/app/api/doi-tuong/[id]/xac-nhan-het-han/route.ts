import { z } from "zod"

import {
  fail,
  notFound,
  ok,
  parseBody,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  ManagementEndError,
  confirmManagementEnd,
  withoutLocation,
} from "@/modules/doi-tuong/services/doi-tuong-repository"

type Params = { id: string }

const bodySchema = z.object({
  denNgay: z.iso.date({ error: "Đến ngày không hợp lệ" }),
})

// POST /api/doi-tuong/:id/xac-nhan-het-han — confirm that the management
// period has ended (admins only, and only from "Đến ngày" onward; checked on
// the stored record, atomically, so it can only happen once).
export const POST = withAuth<Params>(
  async (request, { params, actor, user }) => {
    const parsed = await parseBody(request, bodySchema)
    if ("response" in parsed) return parsed.response

    try {
      const record = await confirmManagementEnd(
        params.id,
        parsed.data.denNgay,
        actor,
        { name: user.name, email: user.email }
      )
      if (!record) return notFound("Không tìm thấy đối tượng")
      return ok(
        withoutLocation(record),
        "Đã xác nhận hết thời hạn quản lý"
      )
    } catch (error) {
      if (error instanceof ManagementEndError) {
        return fail(error.message, error.status)
      }
      throw error
    }
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xác nhận hết thời hạn quản lý",
  }
)
