/** Amounts in VND: whole numbers, typed and shown with thousands separators. */
import { formatNumber } from "@/lib/format"

/** Keeps the digits and groups them: "1500000" -> "1.500.000". */
export function maskMoneyInput(text: string): string {
  // 15 digits stay exact in a JavaScript number.
  const digits = text.replace(/\D/g, "").slice(0, 15)
  return digits ? formatNumber(Number(digits)) : ""
}

/**
 * "1.500.000", "1500000" or 1500000 to 1500000. Undefined when it is not a
 * whole, non-negative amount ("1.5" is not read as 15).
 */
export function parseMoney(input: string | number): number | undefined {
  const text = String(input)
    .trim()
    .replace(/\s*(đ|đồng|vnd|vnđ)$/i, "")
  if (!/^(\d+|\d{1,3}([., ]\d{3})+)$/.test(text)) return undefined
  const amount = Number(text.replace(/\D/g, ""))
  return Number.isSafeInteger(amount) ? amount : undefined
}
