import { fail } from "@/lib/api/route-helpers"
import type { DiaDiem } from "@/modules/dia-diem-nguoi-nuoc-ngoai/services/types/dia-diem-types"

/** 409 that the form turns into a "save anyway?" dialog. */
export const duplicateCccd = (other: DiaDiem) => {
  const message = `Số CCCD này đã được dùng cho địa điểm "${other.tenDiaDiem}". Vẫn lưu?`
  return fail(message, 409, { _confirm: [message] })
}
