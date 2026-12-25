// SERVER ONLY — API handlers of a locked module: unlocking, and its code.
import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { verifyPassword } from "@/lib/auth/verify-password"

import { lockedResponse, type AccessLock } from "./access-lock"
import { changeCodeSchema, unlockSchema } from "./types"

export function createUnlockHandlers(
  lock: AccessLock,
  { notConfigured }: { notConfigured: string }
) {
  // GET — state of the lock. Does not count as activity.
  const GET = withAuth(async (request, { user }) =>
    ok(await lock.getUnlockStatus(request, user))
  )

  // POST { code } — unlock
  const POST = withAuth(async (request, { user }) => {
    const parsed = await parseBody(request, unlockSchema)
    if ("response" in parsed) return parsed.response

    const result = await lock.unlock(parsed.data.code, user)
    if (result.status === "not-configured") return fail(notConfigured, 409)
    if (result.status === "locked") {
      return fail(
        "Bạn đã nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút.",
        429,
        { lockedUntil: [result.lockedUntil] }
      )
    }
    if (result.status === "wrong") {
      return fail(
        `Mã truy cập không đúng. Còn ${result.remaining} lần thử.`,
        400
      )
    }

    const response = ok(null, "Đã mở khóa")
    response.cookies.set(lock.cookie, result.token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: lock.cookiePath,
    })
    return response
  })

  // PATCH — the user is still active on the page
  const PATCH = withAuth(async (request, { user }) =>
    (await lock.hasUnlock(request, user)) ? ok(null) : lockedResponse()
  )

  // DELETE — lock again (the user left the module)
  const DELETE = withAuth(async (request, { user }) => {
    // Only the holder of the current unlock may end it.
    if (await lock.hasUnlock(request, user, { touch: false })) {
      await lock.revokeUnlock(user.id)
    }
    return ok(null, "Đã khóa")
  })

  return { GET, POST, PATCH, DELETE }
}

export function createCodeHandlers(
  lock: AccessLock,
  access?: Parameters<typeof withAuth>[1]
) {
  // GET — whether the code exists, and who changed it last (never the code)
  const GET = withAuth(
    async (_request, { user }) => ok(await lock.getCodeInfo(user.id)),
    access
  )

  // PUT { code, confirmCode, password } — create or change the code
  const PUT = withAuth(async (request, { actor, user }) => {
    const parsed = await parseBody(request, changeCodeSchema)
    if ("response" in parsed) return parsed.response

    const { code, password } = parsed.data
    if (!user.email || !(await verifyPassword(user.id, user.email, password))) {
      return fail("Mật khẩu tài khoản không đúng", 400, {
        password: ["Mật khẩu tài khoản không đúng"],
      })
    }

    await lock.setCode(code, actor)
    return ok(await lock.getCodeInfo(user.id), "Đã lưu mã truy cập mới")
  }, access)

  return { GET, PUT }
}
