import { z } from "zod"

import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { savePreferences } from "@/lib/preferences/preference-repository"
import {
  PREFERENCE_KEY_PATTERN,
  PREFERENCE_MAX_BYTES,
  type Preferences,
} from "@/lib/preferences/types"

const inputSchema = z.object({
  uid: z.string(),
  entries: z
    .record(
      z.string().regex(PREFERENCE_KEY_PATTERN),
      z.object({
        v: z
          .unknown()
          .refine(
            (v) =>
              v !== undefined &&
              JSON.stringify(v).length <= PREFERENCE_MAX_BYTES,
            "Dữ liệu cài đặt quá lớn"
          ),
        t: z.number(),
      })
    )
    .refine((entries) => {
      const count = Object.keys(entries).length
      return count > 0 && count <= 30
    }, "Số mục cài đặt không hợp lệ"),
})

export const PUT = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, inputSchema)
  if ("response" in parsed) return parsed.response
  // A tab left open by another account must not write into this one.
  if (parsed.data.uid !== actor.uid) {
    return fail("Phiên đăng nhập đã đổi sang tài khoản khác", 409)
  }
  await savePreferences(actor.uid, parsed.data.entries as Preferences)
  return ok(null, "Đã lưu cài đặt hiển thị")
})
