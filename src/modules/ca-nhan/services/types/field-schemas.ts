// Field schemas shared by the records of "Cá nhân" (client and server).
import { z } from "zod"

import { toIsoDate } from "@/lib/date-input"
import { formatDate } from "@/lib/format"
import { nullAsMissing } from "@/lib/nullable-input"
import { normalizePhone, PHONE_FORMAT_HINT } from "@/lib/phone"
import { todayInVietnam } from "@/modules/dan-cu/services/dan-cu-periods"

/** Fields set by the server on every personal record. */
export type OwnedRecord = {
  id: string
  /** The only account that may see the record. */
  ownerUid: string
  createdAt?: string
  updatedAt?: string
  createdBy?: string
  updatedBy?: string
  isDeleted?: boolean
}

const lower = (label: string) =>
  label.charAt(0).toLocaleLowerCase("vi") + label.slice(1)

export const requiredText = (label: string, max = 200) =>
  z
    .string({ error: `Vui lòng nhập ${lower(label)}` })
    .trim()
    .min(1, `Vui lòng nhập ${lower(label)}`)
    .max(max, `${label} tối đa ${max} ký tự`)

export const optionalText = (label: string, max = 200) =>
  nullAsMissing(
    z.string().trim().max(max, `${label} tối đa ${max} ký tự`).optional()
  )

/** Empty text is stored as null, so that clearing the field is saved. */
export const emptyAsNull = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    schema.nullable().optional()
  )

/** dd/MM/yyyy (typed, Excel) or yyyy-MM-dd (stored); the result is stored. */
const dateText = (label: string) =>
  z.string({ error: `${label} không hợp lệ` }).transform((text, ctx) => {
    const iso = toIsoDate(text)
    if (iso) return iso
    ctx.addIssue({
      code: "custom",
      message: `${label} không hợp lệ (dd/MM/yyyy)`,
    })
    return z.NEVER
  })

export const optionalDate = (label: string) => emptyAsNull(dateText(label))

export const requiredDate = (label: string) =>
  z
    .string({ error: `Vui lòng nhập ${lower(label)}` })
    .trim()
    .min(1, `Vui lòng nhập ${lower(label)}`)
    .pipe(dateText(label))

export const requiredYear = (label: string) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && /^\d{4}$/.test(value.trim())
        ? Number(value)
        : value,
    z
      .number({ error: `Vui lòng nhập ${lower(label)} (4 chữ số)` })
      .int(`${label} không hợp lệ`)
      .min(1950, `${label} phải từ 1950 trở đi`)
      .refine(
        (year) => year <= Number(todayInVietnam().slice(0, 4)),
        `${label} không được ở tương lai`
      )
  )

/** Text, not a number: leading zeros matter. */
export const optionalCccd = emptyAsNull(
  z
    .string()
    .trim()
    .regex(/^\d{12}$/, "Số CCCD phải gồm đúng 12 chữ số")
)

export const optionalPhone = emptyAsNull(
  z.string().transform((text, ctx) => {
    const phone = normalizePhone(text)
    if (phone) return phone
    ctx.addIssue({
      code: "custom",
      message: `Số điện thoại phải gồm ${PHONE_FORMAT_HINT}`,
    })
    return z.NEVER
  })
)

type DateValue = string | null | undefined

/** Report on `path` when the first date is after the second one. */
export function checkOrder(
  ctx: z.RefinementCtx,
  [fromLabel, from]: [string, DateValue],
  [toLabel, to]: [string, DateValue],
  path: string
) {
  if (from && to && from > to) {
    ctx.addIssue({
      code: "custom",
      path: [path],
      message: `${toLabel} không được trước ${lower(fromLabel)} (${formatDate(from)})`,
    })
  }
}

export function checkNotFuture(
  ctx: z.RefinementCtx,
  label: string,
  value: DateValue,
  path: string
) {
  if (value && value > todayInVietnam()) {
    ctx.addIssue({
      code: "custom",
      path: [path],
      message: `${label} không được ở tương lai`,
    })
  }
}
