// Fictitious sample figures.
import { danCuSchema, type DanCu } from "./types/dan-cu-types"

// Neighborhood totals: [thang, soHo, soThuongTru, soTamTru] in 2026.
const totals = [
  [10, 826, 3290, 381],
  [11, 834, 3314, 397],
  [12, 842, 3338, 413],
]

const rows = totals.map(([thang, soHo, soThuongTru, soTamTru]) => ({
  id: `dc-2026-${thang}`,
  khuPho: "an_loc",
  thang,
  nam: 2026,
  soHo,
  soThuongTru,
  soTamTru,
}))

export const danCuMockData: DanCu[] = danCuSchema.array().parse(rows)
