"use client"

import { AccessCodeCard } from "@/components/access-lock/access-code-card"
import { AccessGate } from "@/components/access-lock/access-gate"

import { CA_NHAN_API } from "../config"

/** Create or change the user's own code. */
export function CaNhanCodeCard({ onSaved }: { onSaved: () => void }) {
  return (
    <AccessCodeCard
      url={`${CA_NHAN_API}/ma-truy-cap`}
      title="Mã truy cập mục Cá nhân"
      description="Mã riêng của bạn, không liên quan đến mã của mục “Người, tụ điểm nghi vấn”. Đổi mã sẽ khóa ngay phiên đang mở. Tài khoản chỉ đăng nhập bằng Google cần đặt mật khẩu ở trang “Quên mật khẩu” trước."
      onSaved={onSaved}
    />
  )
}

/** One unlock opens every page inside; leaving the section locks it again. */
export function CaNhanGate({ children }: { children: React.ReactNode }) {
  return (
    <AccessGate
      url={`${CA_NHAN_API}/unlock`}
      title="Personal"
      renderSetup={(onSaved) => <CaNhanCodeCard onSaved={onSaved} />}
    >
      {children}
    </AccessGate>
  )
}
