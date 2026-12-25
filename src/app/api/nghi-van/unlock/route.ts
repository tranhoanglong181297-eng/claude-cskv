import { createUnlockHandlers } from "@/lib/access-lock/handlers"
import { nghiVanLock } from "@/modules/nghi-van/services/nghi-van-access"

export const { GET, POST, PATCH, DELETE } = createUnlockHandlers(nghiVanLock, {
  notConfigured: "Chưa thiết lập mã truy cập. Liên hệ quản trị viên.",
})
