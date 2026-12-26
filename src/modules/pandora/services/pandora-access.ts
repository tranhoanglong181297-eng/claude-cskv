// SERVER ONLY — opened with the shared code of "Người, tụ điểm nghi vấn", but
// with its own unlock session: opening one module never opens the other.
import { createAccessLock } from "@/lib/access-lock/access-lock"

export const pandoraLock = createAccessLock({
  collection: "pandora_access",
  codeCollection: "nghi_van_access",
  cookie: "pandora_unlock",
  cookiePath: "/api/pandora",
  codeId: () => "code",
})

export const { requireUnlock } = pandoraLock
