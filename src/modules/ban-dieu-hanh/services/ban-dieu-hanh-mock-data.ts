// Fictitious sample records. CCCD numbers start with "000" (not a real
// province code) and phone numbers are made up, so they can never be
// mistaken for real people.
import { KHU_PHO } from "@/config/khu-pho"

import {
  banDieuHanhSchema,
  type BanDieuHanh,
} from "./types/ban-dieu-hanh-types"

type Row = [
  hoTen: string,
  namSinh: number,
  chucVu: BanDieuHanh["chucVu"],
  chucDanhAncs?: NonNullable<BanDieuHanh["chucDanhAncs"]>,
]

const rows: Row[] = [
  ["Nguyễn Văn Bình", 1965, "bi_thu"],
  ["Trần Quốc Dũng", 1970, "truong_khu_pho"],
  ["Lê Thị Hoa", 1972, "truong_ban_mt"],
  ["Phạm Văn Nam", 1980, "ancs", "to_truong"],
  ["Võ Minh Hải", 1985, "ancs", "to_pho"],
  ["Đặng Thị Lý", 1990, "ancs", "to_vien"],
]

export const banDieuHanhMockData: BanDieuHanh[] = banDieuHanhSchema
  .array()
  .parse(
    KHU_PHO.slice(0, 3).flatMap((khuPho, k) =>
      rows.map(([hoTen, namSinh, chucVu, chucDanhAncs], i) => {
        const n = k * rows.length + i
        return {
          id: `bdh-${String(n + 1).padStart(3, "0")}`,
          khuPho: khuPho.value,
          hoTen,
          namSinh,
          noiThuongTru: `Số ${10 + n}, đường số ${1 + (n % 6)}, Khu phố ${khuPho.label}`,
          soCccd: `000${String(200000001 + n)}`,
          chucVu,
          chucDanhAncs: chucDanhAncs ?? null,
          soDienThoai: `09000${String(10000 + n)}`,
          ghiChu: "",
        }
      })
    )
  )
