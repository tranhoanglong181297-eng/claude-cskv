import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import {
  getUnlockStatus,
  hasUnlock,
  lockedResponse,
  revokeUnlock,
  unlock,
  UNLOCK_COOKIE,
  UNLOCK_COOKIE_PATH,
} from "@/modules/nghi-van/services/nghi-van-access"
import { unlockSchema } from "@/modules/nghi-van/services/types/access-types"

// GET — state of the lock. Does not count as activity.
export const GET = withAuth(async (request, { user }) =>
  ok(await getUnlockStatus(request, user))
)

// POST { code } — unlock
export const POST = withAuth(async (request, { user }) => {
  const parsed = await parseBody(request, unlockSchema)
  if ("response" in parsed) return parsed.response

  const result = await unlock(parsed.data.code, user)
  if (result.status === "not-configured") {
    return fail("Chưa thiết lập mã truy cập. Liên hệ quản trị viên.", 409)
  }
  if (result.status === "locked") {
    return fail("Bạn đã nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút.", 429, {
      lockedUntil: [result.lockedUntil],
    })
  }
  if (result.status === "wrong") {
    return fail(`Mã truy cập không đúng. Còn ${result.remaining} lần thử.`, 400)
  }

  const response = ok(null, "Đã mở khóa")
  response.cookies.set(UNLOCK_COOKIE, result.token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: UNLOCK_COOKIE_PATH,
  })
  return response
})

// PATCH — the user is still active on the page
export const PATCH = withAuth(async (request, { user }) =>
  (await hasUnlock(request, user)) ? ok(null) : lockedResponse()
)

// DELETE — lock again (the user left the module)
export const DELETE = withAuth(async (request, { user }) => {
  // Only the holder of the current unlock may end it.
  if (await hasUnlock(request, user, { touch: false })) {
    await revokeUnlock(user.id)
  }
  return ok(null, "Đã khóa")
})
