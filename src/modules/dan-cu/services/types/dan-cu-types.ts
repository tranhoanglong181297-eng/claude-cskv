import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"

/** Optional count. Empty is stored as null, so that clearing a field is saved. */
const soLuong = (label: string) =>
  z
    .number({ error: `${label} phải là số` })
    .int(`${label} phải là số nguyên`)
    .min(0, `${label} không được âm`)
    .nullish()
    .transform((value) => value ?? null)

/** The figures a user enters. Totals are derived, never stored. */
export const danCuInputSchema = z.object({
  khuPho: khuPhoSchema,
  soThuongTru: soLuong("Nhân khẩu thường trú"),
  hoThuongTru: soLuong("Hộ thường trú"),
  soTamTru: soLuong("Nhân khẩu tạm trú"),
  hoTamTru: soLuong("Hộ tạm trú"),
})

/**
 * Body of POST / PATCH: the whole form (an omitted count means empty).
 * `overwrite` confirms replacing today's record.
 */
export const danCuCreateSchema = danCuInputSchema.extend({
  overwrite: z.boolean().optional(),
})

/** One record = the figures of one neighborhood on one day. */
export const danCuSchema = danCuInputSchema.extend({
  id: z.string(),
  /** yyyy-MM-dd, Vietnam time. Set by the server on every save. */
  ngayCapNhat: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type DanCuInput = z.infer<typeof danCuInputSchema>
export type DanCu = z.infer<typeof danCuSchema>
