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
  confirmCommunitySentenceEnd,
  confirmManagementEnd,
  withoutLocation,
} from "@/modules/doi-tuong/services/doi-tuong-repository"
import {
  DIEN_QUAN_LY,
  type DienQuanLyValue,
} from "@/modules/doi-tuong/services/types/doi-tuong-types"

type Params = { id: string }

const bodySchema = z.object({
  denNgay: z.iso.date({ error: "Đến ngày không hợp lệ" }),
  // Which period ends; "Ma túy" when omitted.
  nhom: z.enum(["ma_tuy", "thi_hanh_an"]).default("ma_tuy"),
  // "Ma túy": which management category ends (it may be left out when only
  // one category has this "Đến ngày").
  dienQuanLy: z
    .enum(DIEN_QUAN_LY.map((option) => option.value) as [string, ...string[]])
    .optional(),
})

// POST /api/doi-tuong/:id/xac-nhan-het-han — confirm that the management
// period has ended (admins only, and only from "Đến ngày" onward; checked on
// the stored record, atomically, so it can only happen once).
export const POST = withAuth<Params>(
  async (request, { params, actor, user }) => {
    const parsed = await parseBody(request, bodySchema)
    if ("response" in parsed) return parsed.response

    try {
      const by = { name: user.name, email: user.email }
      const record =
        parsed.data.nhom === "thi_hanh_an"
          ? await confirmCommunitySentenceEnd(
              params.id,
              parsed.data.denNgay,
              actor,
              by
            )
          : await confirmManagementEnd(
              params.id,
              parsed.data.denNgay,
              actor,
              by,
              new Date(),
              parsed.data.dienQuanLy as DienQuanLyValue | undefined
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
