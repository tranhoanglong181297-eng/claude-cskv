import { format, parseISO } from "date-fns"

/** "2026-03-12" -> "12/03/2026". Empty input stays empty. */
export function formatDate(value?: string): string {
  return value ? format(parseISO(value), "dd/MM/yyyy") : ""
}

const numberFormat = new Intl.NumberFormat("vi-VN")

/** 40444 -> "40.444". */
export const formatNumber = (value: number) => numberFormat.format(value)

/** 1500000 or "1.500.000" -> "1.500.000 đ". Empty input stays empty. */
export function formatMoney(value?: number | string | null): string {
  const digits = String(value ?? "").replace(/\D/g, "")
  return digits ? `${formatNumber(Number(digits))} đ` : ""
}

export function labelOf(
  options: readonly { value: string; label: string }[],
  value?: string
): string {
  return options.find((option) => option.value === value)?.label ?? ""
}

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
})

/** ISO time -> date and time in Vietnam. Empty input stays empty. */
export function formatDateTime(value?: string): string {
  return value ? dateTimeFormat.format(new Date(value)) : ""
}
