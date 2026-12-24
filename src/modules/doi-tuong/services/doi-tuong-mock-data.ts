// Fictitious sample records. CCCD numbers start with "000" (not a real
// province code) so they can never be mistaken for real people.
import { doiTuongSchema, type DoiTuong } from "./types/doi-tuong-types"

type Row = [
  hoTen: string,
  tenGoiKhac: string,
  namSinh: number,
  gioiTinh: DoiTuong["gioiTinh"],
  duongSo: number,
  loai: DoiTuong["loai"][number] | DoiTuong["loai"],
  tinhTrang: DoiTuong["tinhTrang"],
]

const rows: Row[] = [
  ["Nguyễn Văn Hùng", "Hùng Đen", 1992, "nam", 1, "ma_tuy", "nguy_co_cao"],
  ["Trần Thị Mai", "Mai Xù", 1988, "nu", 1, ["hinh_su", "ma_tuy"], "can_theo_doi"],
  ["Lê Quốc Bảo", "Bảo Còi", 2001, "nam", 2, "ma_tuy", "can_theo_doi"],
  ["Phạm Minh Tuấn", "Tuấn Sẹo", 1979, "nam", 2, "thi_hanh_an_cong_dong", "nguy_co_cao"],
  ["Võ Thanh Sơn", "Sơn Lùn", 1995, "nam", 2, "hinh_su", "nguy_co_thap"],
  ["Đặng Thị Hồng", "Hồng Mập", 1990, "nu", 3, "thi_hanh_an_cong_dong", "can_theo_doi"],
  ["Bùi Văn Lâm", "Lâm Râu", 1985, "nam", 3, "ma_tuy", "nguy_co_cao"],
  ["Hoàng Đức Anh", "Anh Tí", 2003, "nam", 3, "ma_tuy", "nguy_co_thap"],
  ["Ngô Văn Phúc", "Phúc Cận", 1998, "nam", 3, "hinh_su", "can_theo_doi"],
  ["Dương Thị Lan", "Lan Nhỏ", 1982, "nu", 4, "ma_tuy", "nguy_co_cao"],
  ["Huỳnh Tấn Phát", "Phát Trọc", 1993, "nam", 4, "thi_hanh_an_cong_dong", "nguy_co_thap"],
  ["Phan Văn Đông", "Đông Già", 1975, "nam", 4, "hinh_su", "can_theo_doi"],
  ["Vũ Hải Đăng", "Đăng Ròm", 2000, "nam", 5, "ma_tuy", "nguy_co_cao"],
  ["Trương Công Định", "Định Hí", 1987, "nam", 5, "ma_tuy", "can_theo_doi"],
  ["Lý Thị Thu", "Thu Ốm", 1996, "nu", 5, "thi_hanh_an_cong_dong", "can_theo_doi"],
  ["Đỗ Mạnh Cường", "Cường Đô", 1991, "nam", 6, "hinh_su", "nguy_co_cao"],
  ["Mai Xuân Trường", "Trường Cao", 1983, "nam", 6, "thi_hanh_an_cong_dong", "can_theo_doi"],
  ["Cao Văn Lợi", "Lợi Què", 1999, "nam", 6, "ma_tuy", "nguy_co_thap"],
  ["Tô Minh Khang", "Khang Bin", 2004, "nam", 7, "ma_tuy", "nguy_co_cao"],
  ["Hồ Thị Yến", "Yến Sún", 1994, "nu", 7, "hinh_su", "can_theo_doi"],
  ["Châu Văn Tài", "Tài Mốc", 1980, "nam", 7, "thi_hanh_an_cong_dong", "can_theo_doi"],
  ["Kiều Quang Vinh", "Vinh Ốc", 1997, "nam", 8, "ma_tuy", "nguy_co_cao"],
  ["Tạ Thị Ngọc", "Ngọc Nâu", 1989, "nu", 8, "thi_hanh_an_cong_dong", "nguy_co_thap"],
  ["Lâm Chí Thành", "Thành Lì", 1986, "nam", 8, "hinh_su", "can_theo_doi"],
  ["Trịnh Văn Khoa", "Khoa Mỏ", 1981, "nam", 1, "kinh_te", "nguy_co_cao"],
  ["Đinh Thị Hạnh", "Hạnh Vẹo", 1984, "nu", 2, "kinh_te", "can_theo_doi"],
  ["La Quốc Việt", "Việt Kiều", 1990, "nam", 4, "kinh_te", "nguy_co_thap"],
  ["Nguyễn Hữu Phước", "Phước Hói", 1977, "nam", 5, "kinh_te", "nguy_co_cao"],
  ["Trần Kim Oanh", "Oanh Rỗ", 1992, "nu", 7, "kinh_te", "can_theo_doi"],
]

export const doiTuongMockData: DoiTuong[] = doiTuongSchema.array().parse(
  rows.map(
    ([hoTen, tenGoiKhac, namSinh, gioiTinh, duongSo, loai, tinhTrang], i) => ({
      id: `dt-${String(i + 1).padStart(3, "0")}`,
      khuPho: "an_loc",
      hoTen,
      tenGoiKhac,
      // Mixed precision on purpose: year, month/year and full date.
      namSinh:
        i % 3 === 1
          ? `${String((i % 12) + 1).padStart(2, "0")}/${namSinh}`
          : i % 3 === 2
            ? `${String((i % 28) + 1).padStart(2, "0")}/${String((i % 12) + 1).padStart(2, "0")}/${namSinh}`
            : String(namSinh),
      gioiTinh,
      soCccd: `000${String(100000001 + i)}`,
      noiOHienTai: `Số ${12 + i * 3}, đường số ${duongSo}, Khu phố An Lộc`,
      loai,
      tinhTrang,
      hienTrangCuTru: i % 7 === 6 ? "khong_co_mat_dia_phuong" : "co_mat",
      ghiChu: "",
    })
  )
)
