import { z } from "zod"

import { hinhAnhSchema } from "@/lib/image-input"

import {
  checkNotFuture,
  checkOrder,
  emptyAsNull,
  optionalCccd,
  optionalDate,
  optionalPhone,
  optionalText,
  requiredText,
  type OwnedRecord,
} from "./field-schemas"

export const GIOI_TINH = [
  { value: "nam", label: "Nam" },
  { value: "nu", label: "Nữ" },
  { value: "khac", label: "Khác" },
] as const

export const thongTinInputSchema = z
  .object({
    anhChanDung: hinhAnhSchema,
    hoTen: requiredText("Họ và tên", 100),
    tenGoiKhac: optionalText("Tên gọi khác", 100),
    ngaySinh: optionalDate("Ngày sinh"),
    gioiTinh: emptyAsNull(
      z.enum(["nam", "nu", "khac"], { error: "Giới tính không hợp lệ" })
    ),
    soCccd: optionalCccd,
    ngayCap: optionalDate("Ngày cấp"),
    noiCap: optionalText("Nơi cấp"),
    danToc: optionalText("Dân tộc", 50),
    tonGiao: optionalText("Tôn giáo", 50),
    queQuan: optionalText("Quê quán", 300),
    noiThuongTru: optionalText("Nơi thường trú", 300),
    noiOHienNay: optionalText("Nơi ở hiện nay", 300),
    soDienThoai: optionalPhone,
    email: emptyAsNull(z.string().trim().pipe(z.email("Email không hợp lệ"))),
    donVi: optionalText("Đơn vị"),
    chucVu: optionalText("Chức vụ"),
    capBac: optionalText("Cấp bậc", 100),
    soHieu: optionalText("Số hiệu", 50),
    ngayVaoNganh: optionalDate("Ngày vào ngành"),
    ngayVaoDoan: optionalDate("Ngày vào Đoàn"),
    ngayVaoDang: optionalDate("Ngày vào Đảng"),
    ngayChinhThuc: optionalDate("Ngày chính thức"),
    trinhDoHocVan: optionalText("Trình độ học vấn"),
    trinhDoLyLuan: optionalText("Trình độ lý luận chính trị"),
    ghiChu: optionalText("Ghi chú", 2000),
  })
  .superRefine((value, ctx) => {
    checkNotFuture(ctx, "Ngày sinh", value.ngaySinh, "ngaySinh")
    checkOrder(
      ctx,
      ["Ngày sinh", value.ngaySinh],
      ["Ngày cấp", value.ngayCap],
      "ngayCap"
    )
    checkOrder(
      ctx,
      ["Ngày vào Đảng", value.ngayVaoDang],
      ["Ngày chính thức", value.ngayChinhThuc],
      "ngayChinhThuc"
    )
  })

export type ThongTinInput = z.infer<typeof thongTinInputSchema>
export type ThongTin = ThongTinInput & OwnedRecord
