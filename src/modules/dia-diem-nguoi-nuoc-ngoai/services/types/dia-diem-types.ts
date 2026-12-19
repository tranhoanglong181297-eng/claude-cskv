import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"
import { HALF_LOCATION_ERROR, hasHalfLocation, locationShape } from "@/lib/coordinates"
import { hinhAnhSchema } from "@/lib/image-input"
import { nullAsMissing } from "@/lib/nullable-input"

/** Optional text: empty, missing or null all mean "" (so clearing is saved). */
const optionalText = nullAsMissing(z.string().trim().optional())

const baseShape = {
  khuPho: khuPhoSchema,
  tenDiaDiem: z.string().trim().min(2, "Tên địa điểm phải có ít nhất 2 ký tự"),
  chuDiaDiem: optionalText,
  namSinh: z
    .number({ error: "Năm sinh không hợp lệ" })
    .int("Năm sinh không hợp lệ")
    .min(1900, "Năm sinh phải từ 1900 trở đi")
    .refine((year) => year <= new Date().getFullYear(), {
      message: "Năm sinh không được lớn hơn năm hiện tại",
    })
    .nullable()
    .optional(),
  soCccd: nullAsMissing(
    z
      .string()
      .trim()
      .regex(/^(\d{12})?$/, "Số CCCD phải gồm đúng 12 chữ số")
      .optional()
  ),
  diaChi: optionalText,
  // Both optional: records saved before they existed have neither.
  ...locationShape,
  ghiChu: optionalText,
  hinhAnh: hinhAnhSchema,
}

const baseSchema = z.object(baseShape)

/** Create / full-record validation. Optional values are saved as "" / null. */
export const diaDiemInputSchema = baseSchema
  .superRefine((value, ctx) => {
    if (hasHalfLocation(value)) {
      ctx.addIssue({ code: "custom", path: ["viTri"], message: HALF_LOCATION_ERROR })
    }
  })
  .transform((value) => ({
  ...value,
  // null (not missing) so that clearing the location is saved.
  viDo: value.viDo ?? null,
  kinhDo: value.kinhDo ?? null,
  chuDiaDiem: value.chuDiaDiem ?? "",
  namSinh: value.namSinh ?? null,
  soCccd: value.soCccd ?? "",
  diaChi: value.diaChi ?? "",
  ghiChu: value.ghiChu ?? "",
}))

/**
 * Body of POST: the form. `overwrite` confirms saving although the CCCD is
 * already used by another place.
 */
export const diaDiemCreateSchema = baseSchema.extend({
  overwrite: z.boolean().optional(),
})

/** PATCH body. The merged record is re-checked with diaDiemInputSchema. */
export const diaDiemUpdateSchema = baseSchema.partial().extend({
  overwrite: z.boolean().optional(),
})

export const diaDiemSchema = baseSchema.extend({
  id: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type DiaDiemInput = z.infer<typeof diaDiemInputSchema>
export type DiaDiem = z.infer<typeof diaDiemSchema>

/** Drop the owner's citizen ID, for users who may not see personal data. */
export function withoutPersonalData<T extends { soCccd?: string }>(
  record: T
): T {
  const copy = { ...record }
  delete copy.soCccd
  return copy
}
