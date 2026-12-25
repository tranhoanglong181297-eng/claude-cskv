"use client"

import { AccessGate as SharedAccessGate } from "@/components/access-lock/access-gate"

/** Asks for the shared access code of the module. */
export function AccessGate({ children }: { children: React.ReactNode }) {
  return (
    <SharedAccessGate
      url="/api/nghi-van/unlock"
      title="Người, tụ điểm nghi vấn"
    >
      {children}
    </SharedAccessGate>
  )
}
