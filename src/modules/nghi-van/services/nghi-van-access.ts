// SERVER ONLY — the lock of the module: one code shared by every account.
import { createAccessLock } from "@/lib/access-lock/access-lock"

export const nghiVanLock = createAccessLock({
  collection: "nghi_van_access",
  cookie: "nghi_van_unlock",
  cookiePath: "/api/nghi-van",
  codeId: () => "code",
})

export const { requireUnlock } = nghiVanLock
