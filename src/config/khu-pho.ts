/**
 * The neighborhoods (khu phố) of Phường Bình Long. Single source of truth:
 * forms, filters, the dashboard, Excel and server validation all read it.
 * The order here is the display order.
 */
import { z } from "zod"

export const KHU_PHO = [
  { value: "an_loc", label: "An Lộc" },
  { value: "phu_cuong", label: "Phú Cường" },
  { value: "xa_cam", label: "Xa Cam" },
  { value: "hung_chien", label: "Hưng Chiến" },
  { value: "binh_tay", label: "Bình Tây" },
  { value: "binh_an", label: "Bình An" },
  { value: "phu_duc", label: "Phú Đức" },
  { value: "dong_phat", label: "Đông Phất" },
  { value: "thanh_binh", label: "Thanh Bình" },
] as const

export type KhuPho = (typeof KHU_PHO)[number]["value"]

/** Records saved before the field existed belong here. */
export const DEFAULT_KHU_PHO: KhuPho = "an_loc"

export const WHOLE_WARD_LABEL = "Toàn phường"

/** Former names accepted by the Excel import. */
const ALIASES: Record<string, KhuPho> = {
  "chà là": "thanh_binh",
  "bình tân": "binh_an",
}

export const khuPhoSchema = z.enum(
  KHU_PHO.map((option) => option.value) as [KhuPho, ...KhuPho[]],
  { error: "Vui lòng chọn khu phố" }
)

export function isKhuPho(value: unknown): value is KhuPho {
  return KHU_PHO.some((option) => option.value === value)
}

export function khuPhoLabel(value?: string): string {
  return KHU_PHO.find((option) => option.value === value)?.label ?? ""
}

/**
 * A list from a query parameter ("a,b", or the parameter repeated), without
 * duplicates and in the official order. Unknown values come back separately.
 */
export function parseKhuPhoList(param: string | string[] | undefined) {
  const values = [param ?? []]
    .flat()
    .flatMap((part) => part.split(","))
    .filter(Boolean)
  return {
    selected: KHU_PHO.map((option) => option.value).filter((value) =>
      values.includes(value)
    ),
    unknown: values.filter((value) => !isKhuPho(value)),
  }
}

/** Position in the official order, for sorting. */
export function khuPhoOrder(value?: string): number {
  return KHU_PHO.findIndex((option) => option.value === value)
}

const normalize = (text: string) =>
  text.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi")

/** A typed name (or former name) to its code; null when unknown. */
export function parseKhuPho(text: string): KhuPho | null {
  const name = normalize(text).replace(/^khu phố /, "")
  const match = KHU_PHO.find((option) => normalize(option.label) === name)
  return match?.value ?? ALIASES[name] ?? null
}

/**
 * Text search on the neighborhood name. Very short queries are ignored:
 * "an" would otherwise match everyone in An Lộc.
 */
export function matchesKhuPho(value: string | undefined, query: string) {
  const text = normalize(query)
  return text.length >= 3 && normalize(khuPhoLabel(value)).includes(text)
}
