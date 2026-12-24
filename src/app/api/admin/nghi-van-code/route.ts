import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { verifyPassword } from "@/lib/auth/verify-password"
import { getCodeInfo, setCode } from "@/modules/nghi-van/services/nghi-van-access"
import { changeCodeSchema } from "@/modules/nghi-van/services/types/access-types"

const access = {
  authorize: hasAdminAccess,
  forbiddenMessage: "Chỉ quản trị viên mới được quản lý mã truy cập",
}

// GET — whether the code exists, and who changed it last (never the code)
export const GET = withAuth(async () => ok(await getCodeInfo()), access)

// PUT { code, confirmCode, password } — create or change the code
export const PUT = withAuth(async (request, { actor, user }) => {
  const parsed = await parseBody(request, changeCodeSchema)
  if ("response" in parsed) return parsed.response

  const { code, password } = parsed.data
  if (!user.email || !(await verifyPassword(user.id, user.email, password))) {
    return fail("Mật khẩu tài khoản không đúng", 400, {
      password: ["Mật khẩu tài khoản không đúng"],
    })
  }

  await setCode(code, actor)
  return ok(await getCodeInfo(), "Đã lưu mã truy cập mới")
}, access)
