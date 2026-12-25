import { createUnlockHandlers } from "@/lib/access-lock/handlers"
import { caNhanLock } from "@/modules/ca-nhan/services/ca-nhan-access"

export const { GET, POST, PATCH, DELETE } = createUnlockHandlers(caNhanLock, {
  notConfigured: "Bạn chưa tạo mã truy cập cho mục Cá nhân.",
})
