// SERVER ONLY — the lock of "Cá nhân": every user has their own code.
import { createAccessLock } from "@/lib/access-lock/access-lock"

import { CA_NHAN_API } from "../config"

export const caNhanLock = createAccessLock({
  collection: "ca_nhan_access",
  cookie: "ca_nhan_unlock",
  cookiePath: CA_NHAN_API,
  codeId: (uid) => `code_${uid}`,
})

export const { requireUnlock } = caNhanLock
