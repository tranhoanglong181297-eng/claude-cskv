/**
 * Helpers for INTERNAL API routes (same-origin, session-protected).
 *
 * Internal routes do NOT send the public CORS headers described in CLAUDE.md:
 * they are only called by this app's own pages. Keep the CORS pattern for
 * genuinely public routes (e.g. a public form submit).
 *
 * Response body is always: { success, message, data?, errors?, meta? }
 */
import { NextResponse, type NextRequest } from "next/server"
import type { Session } from "next-auth"
import type { z } from "zod"

import { auth } from "@/auth"
import { getDataMode, type Actor, type DataMode } from "@/lib/firebase/repository"

export type ApiErrors = Record<string, string[] | undefined>

export type ApiResponseBody<T = unknown> = {
  success: boolean
  message: string
  data?: T
  errors?: ApiErrors
  meta?: { mode: DataMode }
}

export type SessionUser = Session["user"]

export function ok<T>(data: T, message = "Thành công", status = 200) {
  return NextResponse.json<ApiResponseBody<T>>(
    { success: true, message, data, meta: { mode: getDataMode() } },
    { status }
  )
}

export function fail(message: string, status: number, errors?: ApiErrors) {
  return NextResponse.json<ApiResponseBody>(
    { success: false, message, ...(errors ? { errors } : {}) },
    { status }
  )
}

export const notFound = (message = "Không tìm thấy dữ liệu") =>
  fail(message, 404)

/** Parse + validate a JSON body. Returns the data or a 400 response. */
export async function parseBody<S extends z.ZodType>(
  request: NextRequest,
  schema: S
): Promise<{ data: z.infer<S> } | { response: NextResponse }> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return { response: fail("Dữ liệu gửi lên không phải JSON hợp lệ", 400) }
  }

  return validate(body, schema)
}

/** Validate a value. Returns the data or a 400 response. */
export function validate<S extends z.ZodType>(
  value: unknown,
  schema: S
): { data: z.infer<S> } | { response: NextResponse } {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    const flattened = parsed.error.flatten() as {
      fieldErrors: ApiErrors
      formErrors: string[]
    }
    return {
      response: fail("Dữ liệu không hợp lệ", 400, {
        ...flattened.fieldErrors,
        ...(flattened.formErrors.length ? { _form: flattened.formErrors } : {}),
      }),
    }
  }
  return { data: parsed.data }
}

type RouteContext<P> = { params: Promise<P> }

type AuthedHandler<P> = (
  request: NextRequest,
  context: { actor: Actor; user: SessionUser; params: P }
) => Promise<NextResponse>

/**
 * Wrap a route handler: requires a NextAuth session (401), optionally checks
 * permissions (403), and turns unexpected errors into a Vietnamese 500.
 *
 * @example
 * export const GET = withAuth(async (_req, { user }) => ok(await repo.list()))
 * export const DELETE = withAuth<{ id: string }>(
 *   async (_req, { params, actor }) => ...,
 *   { authorize: hasAdminAccess }
 * )
 */
export function withAuth<P = Record<string, never>>(
  handler: AuthedHandler<P>,
  options?: {
    authorize?: (user: SessionUser) => boolean
    forbiddenMessage?: string
    /** Extra check after the permission check; a response rejects. */
    guard?: (
      request: NextRequest,
      user: SessionUser
    ) => Promise<NextResponse | null>
  }
) {
  return async (request: NextRequest, context: RouteContext<P>) => {
    const session = await auth()
    if (!session?.user?.id) {
      return fail("Bạn cần đăng nhập để tiếp tục", 401)
    }
    if (options?.authorize && !options.authorize(session.user)) {
      return fail(
        options.forbiddenMessage ?? "Bạn không có quyền thực hiện thao tác này",
        403
      )
    }

    try {
      const rejection = await options?.guard?.(request, session.user)
      if (rejection) return rejection

      const params = (await context?.params) ?? ({} as P)
      return await handler(request, {
        actor: { uid: session.user.id, email: session.user.email },
        user: session.user,
        params,
      })
    } catch (error) {
      console.error(`[api] ${request.method} ${request.nextUrl.pathname}:`, error)
      return fail("Lỗi máy chủ, vui lòng thử lại sau", 500)
    }
  }
}
