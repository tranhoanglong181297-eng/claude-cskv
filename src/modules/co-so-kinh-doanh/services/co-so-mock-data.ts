// Fictitious sample records.
import { coSoSchema, type CoSo } from "./types/co-so-types"

type Row = [
  tenCoSo: string,
  chuCoSo: string,
  toDanPho: number,
  nganhNghe: string,
  loaiNganhAntt: CoSo["loaiNganhAntt"],
  trangThai: CoSo["trangThai"],
]

// loaiNganhAntt "" = not a conditional business line.
const rows: Row[] = [
  ["Tiệm cầm đồ Phát Tài", "Nguyễn Hữu Lộc", 1, "Dịch vụ cầm đồ", "cam_do", "dang_hoat_dong"],
  ["Karaoke Sao Đêm", "Trần Văn Quý", 1, "Karaoke", "karaoke_vu_truong", "dang_hoat_dong"],
  ["Tạp hóa Cô Ba", "Lê Thị Ba", 1, "Bán lẻ tạp hóa", "", "dang_hoat_dong"],
  ["Nhà nghỉ Bình Minh", "Phạm Thị Hoa", 2, "Nhà nghỉ", "luu_tru", "dang_hoat_dong"],
  ["Gas An Lộc", "Võ Minh Hải", 2, "Kinh doanh gas", "khi_xang_dau", "dang_hoat_dong"],
  ["Quán cơm Sáu Thật", "Đặng Văn Sáu", 2, "Ăn uống", "", "dang_hoat_dong"],
  ["Massage Thư Giãn", "Bùi Thị Kim", 3, "Xoa bóp phục hồi sức khỏe", "massage", "tam_ngung"],
  ["Cầm đồ Hai Lúa", "Hoàng Văn Hai", 3, "Dịch vụ cầm đồ", "cam_do", "dang_hoat_dong"],
  ["Khách sạn Hương Sen", "Ngô Thị Sen", 3, "Khách sạn", "luu_tru", "dang_hoat_dong"],
  ["Cây xăng số 4", "Dương Quốc Khánh", 4, "Bán lẻ xăng dầu", "khi_xang_dau", "dang_hoat_dong"],
  ["Tiệm tóc Mỹ Linh", "Huỳnh Mỹ Linh", 4, "Cắt tóc, gội đầu", "", "dang_hoat_dong"],
  ["Karaoke Hoàng Gia", "Phan Tấn Lực", 4, "Karaoke", "karaoke_vu_truong", "da_nghi"],
  ["Nhà trọ Thành Công", "Vũ Thành Công", 5, "Cho thuê phòng trọ", "luu_tru", "dang_hoat_dong"],
  ["Cầm đồ Kim Ngân", "Trương Kim Ngân", 5, "Dịch vụ cầm đồ", "cam_do", "dang_hoat_dong"],
  ["Cửa hàng vật liệu Tân Tiến", "Lý Văn Tiến", 5, "Vật liệu xây dựng", "", "tam_ngung"],
  ["In ấn Đại Phát", "Đỗ Đại Phát", 6, "Photocopy, in ấn", "khac", "dang_hoat_dong"],
  ["Karaoke Gia Đình Vui", "Mai Thanh Vui", 6, "Karaoke", "karaoke_vu_truong", "dang_hoat_dong"],
  ["Điện thoại Cao Cường", "Cao Văn Cường", 6, "Mua bán điện thoại", "", "dang_hoat_dong"],
  ["Spa Ngọc Lan", "Tô Ngọc Lan", 7, "Spa, massage", "massage", "dang_hoat_dong"],
  ["Gas Phước Lộc", "Hồ Phước Lộc", 7, "Kinh doanh gas", "khi_xang_dau", "tam_ngung"],
  ["Cà phê Góc Phố", "Châu Minh Thư", 7, "Giải khát", "", "dang_hoat_dong"],
  ["Nhà nghỉ Hoa Sữa", "Kiều Thị Sữa", 8, "Nhà nghỉ", "luu_tru", "dang_hoat_dong"],
  ["Cầm đồ Tín Nghĩa", "Tạ Văn Nghĩa", 8, "Dịch vụ cầm đồ", "cam_do", "da_nghi"],
  ["Sửa xe Út Hiền", "Lâm Văn Hiền", 8, "Sửa chữa xe máy", "", "dang_hoat_dong"],
]

export const coSoMockData: CoSo[] = coSoSchema.array().parse(
  rows.map(
    (
      [tenCoSo, chuCoSo, toDanPho, nganhNghe, loaiNganhAntt, trangThai],
      i
    ) => ({
      id: `cs-${String(i + 1).padStart(3, "0")}`,
      tenCoSo,
      chuCoSo,
      soDienThoai: `0900000${String(101 + i)}`,
      diaChi: `Số ${5 + i * 7}, đường số ${toDanPho}, Khu phố An Lộc`,
      toDanPho,
      nganhNghe,
      coDieuKienAntt: loaiNganhAntt !== "",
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
