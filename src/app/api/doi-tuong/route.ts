import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  doiTuongRepository,
  isAlreadyManaged,
} from "@/modules/doi-tuong/services/doi-tuong-repository"
import { doiTuongInputSchema } from "@/modules/doi-tuong/services/types/doi-tuong-types"

// GET /api/doi-tuong — list (any signed-in user)
export const GET = withAuth(async () => ok(await doiTuongRepository.list()))

// POST /api/doi-tuong — create (admins only)
export const POST = withAuth(
  async (request, { actor }) => {
    const parsed = await parseBody(request, doiTuongInputSchema)
    if ("response" in parsed) return parsed.response

    if (await isAlreadyManaged(parsed.data)) {
      return fail("Người này đã được quản lý ở cùng loại đối tượng", 409, {
        soCccd: ["Số CCCD đã có trong danh sách đang quản lý"],
      })
    }

    const record = await doiTuongRepository.create(parsed.data, actor)
    return ok(record, "Đã thêm đối tượng", 201)
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được thêm đối tượng",
  }
)
