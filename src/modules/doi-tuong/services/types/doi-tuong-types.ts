import { z } from "zod"

export const LOAI_DOI_TUONG = [
  { value: "ma_tuy", label: "Ma túy" },
  { value: "hinh_su", label: "Hình sự" },
  { value: "kinh_te", label: "Kinh tế" },
  { value: "thi_hanh_an_cong_dong", label: "Thi hành án cộng đồng" },
] as const

export const TINH_TRANG_DOI_TUONG = [
  { value: "dang_quan_ly", label: "Đang quản lý" },
  { value: "da_ket_thuc", label: "Đã kết thúc" },
] as const

export const GIOI_TINH = [
  { value: "nam", label: "Nam" },
  { value: "nu", label: "Nữ" },
  { value: "khac", label: "Khác" },
] as const

export type LoaiDoiTuong = (typeof LOAI_DOI_TUONG)[number]["value"]

const CURRENT_YEAR = new Date().getFullYear()

/** Fields a user can write. Validated on the client and on the server. */
export const doiTuongInputSchema = z.object({
  hoTen: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  namSinh: z
    .number({ error: "Vui lòng nhập năm sinh" })
    .int("Năm sinh không hợp lệ")
    .min(1900, "Năm sinh không hợp lệ")
    .max(CURRENT_YEAR, "Năm sinh không hợp lệ"),
  gioiTinh: z.enum(["nam", "nu", "khac"], {
    error: "Vui lòng chọn giới tính",
  }),
  soCccd: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "Số CCCD phải gồm đúng 12 chữ số"),
  diaChi: z.string().trim().min(1, "Vui lòng nhập địa chỉ"),
  toDanPho: z
    .number({ error: "Vui lòng nhập tổ dân phố" })
    .int("Tổ dân phố phải là số nguyên")
    .min(1, "Tổ dân phố phải từ 1 trở lên")
    .max(999, "Tổ dân phố không hợp lệ"),
  loai: z.enum(["ma_tuy", "hinh_su", "kinh_te", "thi_hanh_an_cong_dong"], {
    error: "Vui lòng chọn loại đối tượng",
  }),
  tinhTrang: z.enum(["dang_quan_ly", "da_ket_thuc"], {
    error: "Vui lòng chọn tình trạng",
  }),
  ngayBatDau: z.iso.date("Vui lòng chọn ngày bắt đầu quản lý"),
  ghiChu: z.string().trim().max(1000, "Ghi chú tối đa 1000 ký tự").optional(),
})

export const doiTuongUpdateSchema = doiTuongInputSchema.partial()

export const doiTuongSchema = doiTuongInputSchema.extend({
  id: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  isDeleted: z.boolean().optional(),
})

export type DoiTuongInput = z.infer<typeof doiTuongInputSchema>
export type DoiTuong = z.infer<typeof doiTuongSchema>
