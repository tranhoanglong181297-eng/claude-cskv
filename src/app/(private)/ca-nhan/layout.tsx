import { CaNhanGate } from "@/modules/ca-nhan/components/access"

export default function CaNhanLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Nothing is loaded until the user's own access code is accepted. The gate
  // stays mounted while moving between the pages below, so one unlock is enough.
  return <CaNhanGate>{children}</CaNhanGate>
}
