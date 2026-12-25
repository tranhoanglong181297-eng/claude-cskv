import { createCodeHandlers } from "@/lib/access-lock/handlers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { nghiVanLock } from "@/modules/nghi-van/services/nghi-van-access"

export const { GET, PUT } = createCodeHandlers(nghiVanLock, {
  authorize: hasAdminAccess,
  forbiddenMessage: "Chỉ quản trị viên mới được quản lý mã truy cập",
})
