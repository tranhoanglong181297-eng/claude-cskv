import type { KhuPho } from "@/config/khu-pho"
import { ALL_PARAM } from "@/lib/preferences/table-state"

export const DOI_TUONG_HREF = "/doi-tuong"
export const CO_SO_HREF = "/co-so-kinh-doanh"

/**
 * A list page URL that keeps the selected neighborhoods. It always names them
 * (or "all"), so the list's saved filters do not change the figures clicked.
 */
export function listHref(
  path: string,
  khuPho: KhuPho[],
  params: Record<string, string> = {}
) {
  const query = new URLSearchParams({
    khuPho: khuPho.length ? khuPho.join(",") : ALL_PARAM,
    ...params,
  }).toString()
  return query ? `${path}?${query}` : path
}
