import { redirect } from "next/navigation"

import { CA_NHAN_MUC } from "@/modules/ca-nhan/config"

export default function CaNhanPage() {
  redirect(`/ca-nhan/${CA_NHAN_MUC[0].slug}`)
}
