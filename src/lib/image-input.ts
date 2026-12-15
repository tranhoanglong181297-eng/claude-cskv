// Upload rules for record photos, shared by the form and the server.
import { z } from "zod"

export const HINH_ANH_MAX_BYTES = 2 * 1024 * 1024
export const HINH_ANH_TYPE_ERROR = "Chỉ chấp nhận ảnh định dạng PNG hoặc JPG"
export const HINH_ANH_SIZE_ERROR = "Dung lượng ảnh tối đa là 2 MB"
/** Matches an accepted upload; group 1 is the MIME type. */
export const HINH_ANH_DATA_URL = /^data:(image\/(?:png|jpeg));base64,/

function dataUrlBytes(value: string) {
  const base64 = value.slice(value.indexOf(",") + 1)
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0
  return (base64.length * 3) / 4 - padding
}

/**
 * Either the id of the stored image (unchanged), a PNG/JPG data URL (new upload),
 * or empty / null (no image).
 */
export const hinhAnhSchema = z
  .string()
  .refine(
    (v) => !v.startsWith("data:") || HINH_ANH_DATA_URL.test(v),
    HINH_ANH_TYPE_ERROR
  )
  .refine(
    (v) => !v.startsWith("data:") || dataUrlBytes(v) <= HINH_ANH_MAX_BYTES,
    HINH_ANH_SIZE_ERROR
  )
  .transform((v) => v || null)
  .nullable()
  .optional()
