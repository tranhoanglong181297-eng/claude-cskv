/**
 * Typed fetch helper for this app's INTERNAL API routes (see route-helpers.ts).
 * Throws ApiError with a Vietnamese message that can go straight to a toast.
 */
import type {
  ApiErrors,
  ApiResponseBody,
} from "@/lib/api/route-helpers"

export class ApiError extends Error {
  status: number
  errors?: ApiErrors

  constructor(message: string, status: number, errors?: ApiErrors) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.errors = errors
  }
}

/** Window event: the server says the module on screen is locked (423). */
export const MODULE_LOCKED_EVENT = "module-locked"

export type ApiResult<T> = {
  data: T
  message: string
  mode?: "firestore" | "mock"
}

async function request<T>(
  url: string,
  init: { method: string; body?: unknown }
): Promise<ApiResult<T>> {
  let response: Response
  try {
    response = await fetch(url, {
      method: init.method,
      headers:
        init.body !== undefined
          ? { "Content-Type": "application/json" }
          : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    })
  } catch {
    throw new ApiError("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng.", 0)
  }

  let payload: ApiResponseBody<T> | null = null
  try {
    payload = (await response.json()) as ApiResponseBody<T>
  } catch {
    // Non-JSON response (e.g. a crash page).
  }

  if (response.status === 423) {
    window.dispatchEvent(new Event(MODULE_LOCKED_EVENT))
  }

  if (!response.ok || !payload?.success) {
    const message =
      payload?.message ??
      (response.status === 401
        ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
        : "Đã xảy ra lỗi, vui lòng thử lại.")
    throw new ApiError(message, response.status, payload?.errors)
  }

  return {
    data: payload.data as T,
    message: payload.message,
    mode: payload.meta?.mode,
  }
}

export const api = {
  get: <T>(url: string) => request<T>(url, { method: "GET" }),
  post: <T>(url: string, body?: unknown) =>
    request<T>(url, { method: "POST", body: body ?? {} }),
  patch: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "PATCH", body }),
  put: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "PUT", body }),
  delete: <T>(url: string) => request<T>(url, { method: "DELETE" }),
}

/** Turn any thrown value into a Vietnamese message for a toast. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return "Đã xảy ra lỗi, vui lòng thử lại."
}
