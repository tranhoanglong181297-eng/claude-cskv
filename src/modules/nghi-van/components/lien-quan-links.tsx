import Link from "next/link"

import { Badge } from "@/components/ui/badge"

import type { LienQuan } from "../services/types/nghi-van-types"

/** Linked subjects open their details; typed names are plain tags. */
export function LienQuanBadge({ item }: { item: LienQuan }) {
  if (!item.doiTuongId) return <Badge variant="outline">{item.ten}</Badge>
  if (item.daXoa) {
    return <Badge variant="outline">{item.ten} (đã xóa)</Badge>
  }
  return (
    <Badge asChild variant="secondary">
      <Link
        href={`/doi-tuong?xem=${encodeURIComponent(item.doiTuongId)}`}
        className="underline underline-offset-2"
        title="Xem chi tiết đối tượng"
      >
        {item.ten}
      </Link>
    </Badge>
  )
}
