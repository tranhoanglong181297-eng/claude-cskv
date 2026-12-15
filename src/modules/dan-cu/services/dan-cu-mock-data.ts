// Fictitious sample figures.
import { danCuSchema, type DanCu } from "./types/dan-cu-types"

// An Lộc: [ngayCapNhat, soThuongTru, hoThuongTru, soTamTru, hoTamTru].
const totals = [
  ["2026-10-15", 3290, 724, 381, 102],
  ["2026-11-16", 3314, 729, 397, 105],
  ["2026-12-14", 3338, 734, 413, 108],
] as const

const rows = totals.map(
  ([ngayCapNhat, soThuongTru, hoThuongTru, soTamTru, hoTamTru]) => ({
    id: `dc-${ngayCapNhat}`,
    khuPho: "an_loc",
    ngayCapNhat,
    soThuongTru,
    hoThuongTru,
    soTamTru,
    hoTamTru,
  })
)

export const danCuMockData: DanCu[] = danCuSchema.array().parse(rows)
