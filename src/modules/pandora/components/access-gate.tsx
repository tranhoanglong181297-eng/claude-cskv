"use client"

import { AccessGate } from "@/components/access-lock/access-gate"

/** Asks for the access code shared with "Người, tụ điểm nghi vấn". */
export function PandoraGate({ children }: { children: React.ReactNode }) {
  return (
    <AccessGate url="/api/pandora/unlock" title="Pandora">
      {children}
    </AccessGate>
  )
}
