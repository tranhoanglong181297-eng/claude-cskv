import { AccessGate } from "@/modules/nghi-van/components/access-gate"
import { NghiVanView } from "@/modules/nghi-van/components/nghi-van-view"

export const metadata = { title: "Người, tụ điểm nghi vấn" }

export default function NghiVanPage() {
  // Nothing is loaded until the access code is accepted.
  return (
    <AccessGate>
      <NghiVanView />
    </AccessGate>
  )
}
