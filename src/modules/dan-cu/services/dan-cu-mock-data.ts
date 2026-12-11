// Fictitious sample figures.
import { danCuSchema, type DanCu } from "./types/dan-cu-types"

// [soHo, soThuongTru, soTamTru] in October 2026, for tổ 1 to 8.
const base = [
  [112, 438, 41],
  [98, 392, 57],
  [125, 501, 33],
  [87, 339, 62],
  [134, 546, 48],
  [76, 301, 29],
  [103, 417, 73],
  [91, 356, 38],
]

const PERIODS = [10, 11, 12]

const rows = PERIODS.flatMap((thang, step) =>
  base.flatMap(([soHo, soThuongTru, soTamTru], index) => {
    const toDanPho = index + 1
    // Tổ 8 has not reported December yet: its latest period stays November.
    if (toDanPho === 8 && thang === 12) return []
    return [
      {
        id: `dc-${toDanPho}-2026-${thang}`,
        toDanPho,
        thang,
        nam: 2026,
        soHo: soHo + step,
        soThuongTru: soThuongTru + step * 3,
        soTamTru: soTamTru + step * 2,
      },
    ]
  })
)

export const danCuMockData: DanCu[] = danCuSchema.array().parse(rows)
