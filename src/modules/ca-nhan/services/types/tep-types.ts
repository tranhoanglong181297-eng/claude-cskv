// Attachments of the personal records: rules shared by the form and the server.
import { z } from "zod"

import { nullAsMissing } from "@/lib/nullable-input"

export const TEP_MAX_BYTES = 5 * 1024 * 1024
export const TEP_MAX_COUNT = 5

/** Accepted extensions, how they are served, and the bytes they start with. */
export const TEP_TYPES: Record<string, { mime: string; signature: number[] }> = {
  pdf: { mime: "application/pdf", signature: [0x25, 0x50, 0x44, 0x46] },
  png: { mime: "image/png", signature: [0x89, 0x50, 0x4e, 0x47] },
  jpg: { mime: "image/jpeg", signature: [0xff, 0xd8, 0xff] },
  jpeg: { mime: "image/jpeg", signature: [0xff, 0xd8, 0xff] },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    signature: [0x50, 0x4b, 0x03, 0x04],
  },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    signature: [0x50, 0x4b, 0x03, 0x04],
  },
}

export const TEP_TYPE_ERROR = "Chỉ chấp nhận tệp PDF, JPG, PNG, DOCX hoặc XLSX"
export const TEP_SIZE_ERROR = "Mỗi tệp tối đa 5 MB"

export const tepType = (fileName: string) => {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? ""
  return Object.keys(TEP_TYPES).includes(extension) ? TEP_TYPES[extension] : undefined
}

/** A saved file (`id`), or a new one (`duLieu`, base64 without a prefix). */
const tepSchema = z
  .object({
    id: z.string().default(""),
    ten: z.string().trim().min(1, "Tệp không có tên").max(200, "Tên tệp quá dài"),
    kichThuoc: z.number().int().nonnegative().default(0),
    duLieu: z
      .string()
      .max(Math.ceil(TEP_MAX_BYTES / 3) * 4, TEP_SIZE_ERROR)
      .optional(),
  })
  .refine((tep) => tep.id || tep.duLieu, "Tệp không hợp lệ")
  .refine((tep) => tep.id || tepType(tep.ten), TEP_TYPE_ERROR)

export const tepListSchema = nullAsMissing(
  z
    .array(tepSchema)
    .max(TEP_MAX_COUNT, `Tối đa ${TEP_MAX_COUNT} tệp đính kèm`)
    .optional()
)

export type TepInput = z.infer<typeof tepSchema>
export type TepDinhKem = { id: string; ten: string; kichThuoc: number }
