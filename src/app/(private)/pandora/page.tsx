import { PandoraGate } from "@/modules/pandora/components/access-gate"
import { PandoraView } from "@/modules/pandora/components/pandora-view"

export const metadata = { title: "Pandora" }

export default function PandoraPage() {
  // Nothing is loaded until the access code is accepted.
  return (
    <PandoraGate>
      <PandoraView />
    </PandoraGate>
  )
}
