import { z } from "zod"

export const ACCESS_CODE_LENGTH = 6
/** HTTP status of a request made without a valid unlock. */
export const MODULE_LOCKED_STATUS = 423

const accessCodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Mã truy cập phải gồm đúng 6 chữ số")

export const unlockSchema = z.object({ code: accessCodeSchema })

export const changeCodeSchema = z
  .object({
    code: accessCodeSchema,
    confirmCode: z.string(),
    password: z.string().min(1, "Vui lòng nhập mật khẩu tài khoản của bạn"),
  })
  .refine((value) => value.code === value.confirmCode, {
    path: ["confirmCode"],
    message: "Mã nhập lại không khớp",
  })

export type ChangeCodeInput = z.infer<typeof changeCodeSchema>

export type UnlockStatus = {
  unlocked: boolean
  /** False until an administrator has created the code. */
  configured: boolean
  /** ISO time until which this account may not try again. */
  lockedUntil?: string
}

export type AccessCodeInfo = {
  configured: boolean
  updatedAt?: string
  updatedBy?: string
}
