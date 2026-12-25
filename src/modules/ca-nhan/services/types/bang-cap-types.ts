import { z } from "zod"

import {
  checkOrder,
  optionalDate,
  optionalText,
  requiredText,
  type OwnedRecord,
} from "./field-schemas"
import { tepListSchema, type TepDinhKem } from "./tep-types"

export const LOAI_BANG_CAP = [
  { value: "van_bang", label: "Văn bằng" },
  { value: "chung_chi", label: "Chứng chỉ" },
  { value: "giay_chung_nhan", label: "Giấy chứng nhận" },
] as const

export const bangCapInputSchema = z
  .object({
    loai: z.enum(["van_bang", "chung_chi", "giay_chung_nhan"], {
      error: "Vui lòng chọn loại",
    }),
    ten: requiredText("Tên bằng cấp"),
    chuyenNganh: optionalText("Chuyên ngành"),
    coSoDaoTao: optionalText("Cơ sở đào tạo"),
    hinhThucDaoTao: optionalText("Hình thức đào tạo", 100),
    trinhDo: optionalText("Trình độ", 100),
    xepLoai: optionalText("Xếp loại", 100),
    thoiGianDaoTao: optionalText("Thời gian đào tạo", 100),
    ngayCap: optionalDate("Ngày cấp"),
    soHieu: optionalText("Số hiệu", 100),
    ngayHetHan: optionalDate("Ngày hết hạn"),
    tepDinhKem: tepListSchema,
    ghiChu: optionalText("Ghi chú", 2000),
  })
  .superRefine((value, ctx) =>
    checkOrder(
      ctx,
      ["Ngày cấp", value.ngayCap],
      ["Ngày hết hạn", value.ngayHetHan],
      "ngayHetHan"
    )
  )

export type BangCapInput = z.infer<typeof bangCapInputSchema>
export type BangCap = Omit<BangCapInput, "tepDinhKem"> &
  OwnedRecord & { tepDinhKem?: TepDinhKem[] }
