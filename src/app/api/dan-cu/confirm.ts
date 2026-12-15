import { fail } from "@/lib/api/route-helpers"

const QUESTION =
  "Khu phố này đã có số liệu ngày hôm nay. Cập nhật bằng số liệu vừa nhập?"

/** 409 that the form turns into a confirmation dialog. */
export const needsConfirm = () => fail(QUESTION, 409, { _confirm: [QUESTION] })
