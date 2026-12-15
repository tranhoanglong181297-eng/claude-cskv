import { z } from "zod"

import { khuPhoSchema } from "@/config/khu-pho"

const soLuong = (label: string) =>
  z
    .number({ error: `Vui lòng nhập ${label}` })
    .int(`${label[0].toUpperCase()}${label.slice(1)} phải là số nguyên`)
    .min(0, `${label[0].toUpperCase()}${label.slice(1)} không được âm`)

/** One record = the figures of one neighborhood for one month. */
export const danCuInputSchema = z.object({
  khuPho: khuPhoSchema,
  thang: z
    .number({ error: "Vui lòng nhập tháng" })
    .int("Tháng không hợp lệ")
    .min(1, "Tháng phải từ 1 đến 12")
    .max(12, "Tháng phải từ 1 đến 12"),
  nam: z
    .number({ error: "Vui lòng nhập năm" })
    .int("Năm không hợp lệ")
    .min(2000, "Năm phải từ 2000 trở đi")
    .max(2100, "Năm không hợp lệ"),
  soHo: soLuong("số hộ"),
  soThuongTru: soLuong("số nhân khẩu thường trú"),
  soTamTru: soLuong("số nhân khẩu tạm trú"),
})

export const danCuUpdateSchema = danCuInputSchema.partial()

export const danCuSchema = danCuInputSchema.extend({
  id: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type DanCuInput = z.infer<typeof danCuInputSchema>
export type DanCu = z.infer<typeof danCuSchema>
