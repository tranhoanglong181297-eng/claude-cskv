import { api } from "@/lib/api/client"
import { createRecordService } from "@/lib/api/record-service"

import { CA_NHAN_API } from "../config"
import type { BangCap, BangCapInput } from "./types/bang-cap-types"
import type { CongTac, CongTacInput } from "./types/cong-tac-types"
import type { GiaDinh, GiaDinhInput } from "./types/gia-dinh-types"
import type { KhenThuong, KhenThuongInput } from "./types/khen-thuong-types"
import type { DanhMucInput, KeKhai, KeKhaiInput } from "./types/tai-san-types"
import type { ThangCap, ThangCapInput } from "./types/thang-cap-types"
import type { ThongTin, ThongTinInput } from "./types/thong-tin-types"
import type { XepLoai, XepLoaiInput } from "./types/xep-loai-types"

const url = (slug: string) => `${CA_NHAN_API}/${slug}`

export const congTacService = createRecordService<CongTac, CongTacInput>(
  url("qua-trinh-cong-tac")
)
export const xepLoaiService = createRecordService<XepLoai, XepLoaiInput>(
  url("xep-loai-hang-nam")
)
export const thangCapService = createRecordService<ThangCap, ThangCapInput>(
  url("thang-cap-bac-ham")
)
export const bangCapService = createRecordService<BangCap, BangCapInput>(
  url("bang-cap")
)
export const khenThuongService = createRecordService<
  KhenThuong,
  KhenThuongInput
>(url("khen-thuong"))
export const keKhaiService = createRecordService<KeKhai, KeKhaiInput>(
  url("ke-khai-tai-san")
)
export const giaDinhService = createRecordService<GiaDinh, GiaDinhInput>(
  url("gia-dinh")
)

export const thongTinService = {
  get: () => api.get<ThongTin | null>(url("thong-tin")),
  save: (input: ThongTinInput) => api.put<ThongTin>(url("thong-tin"), input),
}

export const danhMucService = {
  get: () => api.get<DanhMucInput>(url("danh-muc")),
  save: (input: DanhMucInput) => api.put<DanhMucInput>(url("danh-muc"), input),
}
