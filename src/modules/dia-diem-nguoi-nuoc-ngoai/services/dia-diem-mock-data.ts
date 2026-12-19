// Fictitious sample records.
import { diaDiemSchema, type DiaDiem } from "./types/dia-diem-types"

type Row = [
  tenDiaDiem: string,
  chuDiaDiem: string,
  namSinh: number | null,
  soCccd: string,
  khuPho: string,
  ghiChu: string,
]

const rows: Row[] = [
  ["Nhà hàng Sunrise", "Nguyễn Văn An", 1982, "070082000101", "an_loc", "Khách nước ngoài thường xuyên"],
  ["Quán bar Blue Moon", "Trần Thị Bình", 1990, "070090000102", "an_loc", ""],
  ["Nhà nghỉ Green House", "Lê Văn Cường", 1975, "", "an_loc", "Chưa cập nhật CCCD"],
  ["Cà phê Lotus", "Phạm Thị Dung", 1988, "070088000104", "an_loc", ""],
  ["Phòng khám Âu Á", "Hoàng Văn Em", null, "", "an_loc", "Chủ cơ sở chưa rõ năm sinh"],
]

export const diaDiemMockData: DiaDiem[] = diaDiemSchema.array().parse(
  rows.map(([tenDiaDiem, chuDiaDiem, namSinh, soCccd, khuPho, ghiChu], i) => ({
    id: `ddnnn-${String(i + 1).padStart(3, "0")}`,
    khuPho,
    tenDiaDiem,
    chuDiaDiem,
    namSinh,
    soCccd,
    diaChi: `Số ${10 + i * 6}, đường số ${i + 1}, Khu phố An Lộc`,
    viDo: 11.65 + i / 1000,
    kinhDo: 106.6 + i / 1000,
    ghiChu,
  }))
)
