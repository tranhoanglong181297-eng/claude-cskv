import { format, parseISO } from "date-fns"

/** "2026-03-12" -> "12/03/2026". Empty input stays empty. */
export function formatDate(value?: string): string {
  return value ? format(parseISO(value), "dd/MM/yyyy") : ""
}

const numberFormat = new Intl.NumberFormat("vi-VN")

/** 40444 -> "40.444". */
export const formatNumber = (value: number) => numberFormat.format(value)

export function labelOf(
  options: readonly { value: string; label: string }[],
  value?: string
): string {
  return options.find((option) => option.value === value)?.label ?? ""
}
