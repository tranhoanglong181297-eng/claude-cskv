// Fictitious sample records.
import { coSoSchema, type CoSo } from "./types/co-so-types"

type Row = [
  tenCoSo: string,
  chuCoSo: string,
  duongSo: number,
  nganhNghe: string,
  loaiHinh: CoSo["loaiHinh"],
  loaiNganhAntt: CoSo["loaiNganhAntt"],
  trangThai: CoSo["trangThai"],
]

// loaiNganhAntt is only set for loaiHinh "co_dkantt".
const rows: Row[] = [
  ["Tiệm cầm đồ Phát Tài", "Nguyễn Hữu Lộc", 1, "Dịch vụ cầm đồ", "co_dkantt", "cam_do", "dang_hoat_dong"],
  ["Karaoke Sao Đêm", "Trần Văn Quý", 1, "Karaoke", "co_dkantt", "karaoke_vu_truong", "dang_hoat_dong"],
  ["Tạp hóa Cô Ba", "Lê Thị Ba", 1, "Bán lẻ tạp hóa", "khac", "", "dang_hoat_dong"],
  ["Nhà nghỉ Bình Minh", "Phạm Thị Hoa", 2, "Nhà nghỉ", "co_dkantt", "luu_tru", "dang_hoat_dong"],
  ["Gas An Lộc", "Võ Minh Hải", 2, "Kinh doanh gas", "co_dkantt", "khi_xang_dau", "dang_hoat_dong"],
  ["Quán cơm Sáu Thật", "Đặng Văn Sáu", 2, "Ăn uống", "khac", "", "dang_hoat_dong"],
  ["Massage Thư Giãn", "Bùi Thị Kim", 3, "Xoa bóp phục hồi sức khỏe", "co_dkantt", "massage", "tam_ngung"],
  ["Cầm đồ Hai Lúa", "Hoàng Văn Hai", 3, "Dịch vụ cầm đồ", "co_dkantt", "cam_do", "dang_hoat_dong"],
  ["Khách sạn Hương Sen", "Ngô Thị Sen", 3, "Khách sạn", "co_dkantt", "luu_tru", "dang_hoat_dong"],
  ["Cây xăng số 4", "Dương Quốc Khánh", 4, "Bán lẻ xăng dầu", "co_dkantt", "khi_xang_dau", "dang_hoat_dong"],
  ["Tiệm tóc Mỹ Linh", "Huỳnh Mỹ Linh", 4, "Cắt tóc, gội đầu", "khac", "", "dang_hoat_dong"],
  ["Karaoke Hoàng Gia", "Phan Tấn Lực", 4, "Karaoke", "co_dkantt", "karaoke_vu_truong", "da_nghi"],
  ["Nhà trọ Thành Công", "Vũ Thành Công", 5, "Cho thuê phòng trọ", "nha_tro", "", "dang_hoat_dong"],
  ["Cầm đồ Kim Ngân", "Trương Kim Ngân", 5, "Dịch vụ cầm đồ", "co_dkantt", "cam_do", "dang_hoat_dong"],
  ["Cửa hàng vật liệu Tân Tiến", "Lý Văn Tiến", 5, "Vật liệu xây dựng", "khac", "", "tam_ngung"],
  ["In ấn Đại Phát", "Đỗ Đại Phát", 6, "Photocopy, in ấn", "co_dkantt", "khac", "dang_hoat_dong"],
  ["Karaoke Gia Đình Vui", "Mai Thanh Vui", 6, "Karaoke", "co_dkantt", "karaoke_vu_truong", "dang_hoat_dong"],
  ["Điện thoại Cao Cường", "Cao Văn Cường", 6, "Mua bán điện thoại", "khac", "", "dang_hoat_dong"],
  ["Spa Ngọc Lan", "Tô Ngọc Lan", 7, "Spa, massage", "co_dkantt", "massage", "dang_hoat_dong"],
  ["Gas Phước Lộc", "Hồ Phước Lộc", 7, "Kinh doanh gas", "co_dkantt", "khi_xang_dau", "tam_ngung"],
  ["Cà phê Góc Phố", "Châu Minh Thư", 7, "Giải khát", "khac", "", "dang_hoat_dong"],
  ["Nhà nghỉ Hoa Sữa", "Kiều Thị Sữa", 8, "Nhà nghỉ", "co_dkantt", "luu_tru", "dang_hoat_dong"],
  ["Cầm đồ Tín Nghĩa", "Tạ Văn Nghĩa", 8, "Dịch vụ cầm đồ", "co_dkantt", "cam_do", "da_nghi"],
  ["Sửa xe Út Hiền", "Lâm Văn Hiền", 8, "Sửa chữa xe máy", "khac", "", "dang_hoat_dong"],
  ["Nhà trọ Hồng Phúc", "Đinh Hồng Phúc", 2, "Cho thuê phòng trọ", "nha_tro", "", "dang_hoat_dong"],
  ["Nhà trọ Minh Tâm", "La Minh Tâm", 6, "Cho thuê phòng trọ", "nha_tro", "", "tam_ngung"],
  ["Nhà nguyên căn 12A", "Trịnh Văn Bảo", 1, "Cho thuê nhà nguyên căn", "nha_nguyen_can", "", "dang_hoat_dong"],
  ["Nhà nguyên căn Hẻm 5", "Quách Thị Lụa", 4, "Cho thuê nhà nguyên căn", "nha_nguyen_can", "", "dang_hoat_dong"],
  ["Nhà nguyên căn Vườn Xoài", "Từ Văn Đức", 7, "Cho thuê nhà nguyên căn", "nha_nguyen_can", "", "da_nghi"],
]

export const coSoMockData: CoSo[] = coSoSchema.array().parse(
  rows.map(
    (
      [tenCoSo, chuCoSo, duongSo, nganhNghe, loaiHinh, loaiNganhAntt, trangThai],
      i
    ) => ({
      id: `cs-${String(i + 1).padStart(3, "0")}`,
      khuPho: "an_loc",
      tenCoSo,
      chuCoSo,
      soDienThoai: `0900000${String(101 + i)}`,
      diaChi: `Số ${5 + i * 7}, đường số ${duongSo}, Khu phố An Lộc`,
      nganhNghe,
      loaiHinh,
      coDieuKienAntt: loaiHinh === "co_dkantt",
      loaiNganhAntt,
      soGiayChungNhan: loaiNganhAntt
        ? `GCN-${String(i + 1).padStart(3, "0")}/ANTT`
        : "",
      ngayCap: loaiNganhAntt
        ? `2025-${String((i % 12) + 1).padStart(2, "0")}-15`
        : "",
      trangThai,
    })
  )
)
