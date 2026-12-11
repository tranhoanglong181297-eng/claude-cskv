// Fictitious sample records. CCCD numbers start with "000" (not a real
// province code) so they can never be mistaken for real people.
import { doiTuongSchema, type DoiTuong } from "./types/doi-tuong-types"

type Row = [
  hoTen: string,
  namSinh: number,
  gioiTinh: DoiTuong["gioiTinh"],
  toDanPho: number,
  loai: DoiTuong["loai"],
  tinhTrang: DoiTuong["tinhTrang"],
  ngayBatDau: string,
]

const rows: Row[] = [
  ["Nguyễn Văn Hùng", 1992, "nam", 1, "ma_tuy", "dang_quan_ly", "2025-03-12"],
  ["Trần Thị Mai", 1988, "nu", 1, "hinh_su", "dang_quan_ly", "2024-11-05"],
  ["Lê Quốc Bảo", 2001, "nam", 2, "ma_tuy", "dang_quan_ly", "2026-01-20"],
  ["Phạm Minh Tuấn", 1979, "nam", 2, "thi_hanh_an_cong_dong", "dang_quan_ly", "2025-07-01"],
  ["Võ Thanh Sơn", 1995, "nam", 2, "hinh_su", "da_ket_thuc", "2023-04-18"],
  ["Đặng Thị Hồng", 1990, "nu", 3, "thi_hanh_an_cong_dong", "dang_quan_ly", "2026-02-10"],
  ["Bùi Văn Lâm", 1985, "nam", 3, "ma_tuy", "dang_quan_ly", "2024-09-23"],
  ["Hoàng Đức Anh", 2003, "nam", 3, "ma_tuy", "da_ket_thuc", "2024-02-14"],
  ["Ngô Văn Phúc", 1998, "nam", 3, "hinh_su", "dang_quan_ly", "2025-12-02"],
  ["Dương Thị Lan", 1982, "nu", 4, "ma_tuy", "dang_quan_ly", "2025-05-30"],
  ["Huỳnh Tấn Phát", 1993, "nam", 4, "thi_hanh_an_cong_dong", "da_ket_thuc", "2023-08-09"],
  ["Phan Văn Đông", 1975, "nam", 4, "hinh_su", "dang_quan_ly", "2026-04-15"],
  ["Vũ Hải Đăng", 2000, "nam", 5, "ma_tuy", "dang_quan_ly", "2026-06-08"],
  ["Trương Công Định", 1987, "nam", 5, "ma_tuy", "dang_quan_ly", "2025-10-17"],
  ["Lý Thị Thu", 1996, "nu", 5, "thi_hanh_an_cong_dong", "dang_quan_ly", "2026-03-25"],
  ["Đỗ Mạnh Cường", 1991, "nam", 6, "hinh_su", "dang_quan_ly", "2025-01-09"],
  ["Mai Xuân Trường", 1983, "nam", 6, "thi_hanh_an_cong_dong", "dang_quan_ly", "2024-12-19"],
  ["Cao Văn Lợi", 1999, "nam", 6, "ma_tuy", "da_ket_thuc", "2023-11-27"],
  ["Tô Minh Khang", 2004, "nam", 7, "ma_tuy", "dang_quan_ly", "2026-08-11"],
  ["Hồ Thị Yến", 1994, "nu", 7, "hinh_su", "dang_quan_ly", "2026-05-06"],
  ["Châu Văn Tài", 1980, "nam", 7, "thi_hanh_an_cong_dong", "dang_quan_ly", "2025-09-14"],
  ["Kiều Quang Vinh", 1997, "nam", 8, "ma_tuy", "dang_quan_ly", "2026-07-22"],
  ["Tạ Thị Ngọc", 1989, "nu", 8, "thi_hanh_an_cong_dong", "da_ket_thuc", "2024-05-03"],
  ["Lâm Chí Thành", 1986, "nam", 8, "hinh_su", "dang_quan_ly", "2026-09-29"],
  ["Trịnh Văn Khoa", 1981, "nam", 1, "kinh_te", "dang_quan_ly", "2025-04-21"],
  ["Đinh Thị Hạnh", 1984, "nu", 2, "kinh_te", "dang_quan_ly", "2026-06-30"],
  ["La Quốc Việt", 1990, "nam", 4, "kinh_te", "da_ket_thuc", "2023-10-12"],
  ["Nguyễn Hữu Phước", 1977, "nam", 5, "kinh_te", "dang_quan_ly", "2025-11-08"],
  ["Trần Kim Oanh", 1992, "nu", 7, "kinh_te", "dang_quan_ly", "2026-10-03"],
]

export const doiTuongMockData: DoiTuong[] = doiTuongSchema.array().parse(
  rows.map(
    ([hoTen, namSinh, gioiTinh, toDanPho, loai, tinhTrang, ngayBatDau], i) => ({
      id: `dt-${String(i + 1).padStart(3, "0")}`,
      hoTen,
      namSinh,
      gioiTinh,
      soCccd: `000${String(100000001 + i)}`,
      diaChi: `Số ${12 + i * 3}, đường số ${toDanPho}, Khu phố An Lộc`,
      toDanPho,
      loai,
      tinhTrang,
      ngayBatDau,
      ghiChu:
        tinhTrang === "da_ket_thuc" ? "Đã hết thời hạn quản lý" : "",
    })
  )
)
