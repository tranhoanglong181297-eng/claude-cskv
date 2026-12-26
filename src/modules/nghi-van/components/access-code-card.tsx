"use client"

import { AccessCodeCard as SharedAccessCodeCard } from "@/components/access-lock/access-code-card"

/** Administrators create or change the module's shared access code. */
export function AccessCodeCard() {
  return (
    <SharedAccessCodeCard
      url="/api/admin/nghi-van-code"
      title="Mã truy cập mục nghi vấn"
      description="Một mã dùng chung để mở mục “Người, tụ điểm nghi vấn” và mục “Pandora”. Đổi mã sẽ khóa ngay mọi phiên đang mở."
    />
  )
}
