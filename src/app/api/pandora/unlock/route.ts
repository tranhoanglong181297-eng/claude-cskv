import { createUnlockHandlers } from "@/lib/access-lock/handlers"
import { pandoraLock } from "@/modules/pandora/services/pandora-access"

export const { GET, POST, PATCH, DELETE } = createUnlockHandlers(pandoraLock, {
  notConfigured: "Chưa thiết lập mã truy cập. Liên hệ quản trị viên.",
})
