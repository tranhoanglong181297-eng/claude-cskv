import { z } from "zod"

/**
 * Customer record as returned by the API.
 * System fields (createdAt, updatedAt, createdBy, …) are managed by
 * src/lib/firebase/repository.ts.
 */
export const customerSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  phoneNumber: z.string(),
  serviceName: z.string(),
  status: z.string(),
  priority: z.string(),
  /** Legacy owner field from the template; kept for old Firestore data. */
  userId: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type Customer = z.infer<typeof customerSchema>

/** Fields a user can write (create). Validated on the server. */
export const customerInputSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^[0-9+\s.-]{9,20}$/, "Số điện thoại không hợp lệ"),
  serviceName: z.string().min(1, "Vui lòng chọn dịch vụ"),
  status: z.string().min(1, "Vui lòng chọn trạng thái"),
  priority: z.string().min(1, "Vui lòng chọn mức ưu tiên"),
})

export type CustomerInput = z.infer<typeof customerInputSchema>

/** Partial update (PATCH). */
export const customerUpdateSchema = customerInputSchema.partial()

export type CustomerUpdate = z.infer<typeof customerUpdateSchema>
