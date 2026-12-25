import { z } from "zod"

import {
  checkNotFuture,
  optionalCccd,
  optionalDate,
  optionalPhone,
  optionalText,
  requiredText,
  type OwnedRecord,
} from "./field-schemas"

/** No commas in the labels: Excel uses them to separate dropdown choices. */
export const QUAN_HE = [
  { value: "vo", label: "Vợ" },
  { value: "chong", label: "Chồng" },
  { value: "con", label: "Con" },
  { value: "cha_de", label: "Cha đẻ" },
  { value: "me_de", label: "Mẹ đẻ" },
  { value: "cha_vo", label: "Cha vợ" },
  { value: "me_vo", label: "Mẹ vợ" },
  { value: "cha_chong", label: "Cha chồng" },
  { value: "me_chong", label: "Mẹ chồng" },
  { value: "anh_ruot", label: "Anh ruột" },
  { value: "chi_ruot", label: "Chị ruột" },
  { value: "em_ruot", label: "Em ruột" },
  { value: "ong", label: "Ông" },
  { value: "ba", label: "Bà" },
  { value: "khac", label: "Khác" },
] as const

export const TINH_TRANG = [
  { value: "con_song", label: "Còn sống" },
  { value: "da_mat", label: "Đã mất" },
] as const

type QuanHe = (typeof QUAN_HE)[number]["value"]

export const giaDinhInputSchema = z
  .object({
    quanHe: z.enum(
      QUAN_HE.map((option) => option.value) as [QuanHe, ...QuanHe[]],
      { error: "Vui lòng chọn quan hệ" }
    ),
    hoTen: requiredText("Họ và tên", 100),
    ngaySinh: optionalDate("Ngày sinh"),
    soCccd: optionalCccd,
    ngheNghiep: optionalText("Nghề nghiệp"),
    noiCongTac: optionalText("Nơi công tác", 300),
    noiOHienNay: optionalText("Nơi ở hiện nay", 300),
    soDienThoai: optionalPhone,
    tinhTrang: z.enum(["con_song", "da_mat"], {
      error: "Vui lòng chọn tình trạng",
    }),
    ghiChu: optionalText("Ghi chú", 2000),
  })
  .superRefine((value, ctx) =>
    checkNotFuture(ctx, "Ngày sinh", value.ngaySinh, "ngaySinh")
  )

export type GiaDinhInput = z.infer<typeof giaDinhInputSchema>
export type GiaDinh = GiaDinhInput & OwnedRecord
