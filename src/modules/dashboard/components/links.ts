import type { KhuPho } from "@/config/khu-pho"

export const DOI_TUONG_HREF = "/doi-tuong"
export const CO_SO_HREF = "/co-so-kinh-doanh"

/** A list page URL that keeps the selected neighborhoods. */
export function listHref(
  path: string,
  khuPho: KhuPho[],
  params: Record<string, string> = {}
) {
  const query = new URLSearchParams({
    ...(khuPho.length ? { khuPho: khuPho.join(",") } : {}),
    ...params,
  }).toString()
  return query ? `${path}?${query}` : path
}
