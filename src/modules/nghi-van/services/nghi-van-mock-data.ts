// Fictitious sample records (mock mode only).
import type { NghiVan } from "./types/nghi-van-types"

export const nghiVanMockData: NghiVan[] = [
  {
    id: "nv-001",
    loai: "nguoi",
    ten: "Nguyễn Văn A (mẫu)",
    thongTin:
      "Thường xuyên tiếp người lạ vào đêm khuya.\nCần xác minh thêm.",
    lienQuan: [
      { doiTuongId: "dt-001", ten: "" },
      { doiTuongId: "", ten: "Tèo (mẫu)" },
    ],
    diaChi: "12 đường số 1",
    khuPho: "an_loc",
    hinhAnh: [],
  },
  {
    id: "nv-002",
    loai: "tu_diem",
    ten: "Quán nước đầu hẻm (mẫu)",
    thongTin: "Có dấu hiệu tụ tập đánh bạc vào cuối tuần.",
    lienQuan: [],
    diaChi: "Hẻm 25 đường số 3",
    khuPho: "phu_cuong",
    hinhAnh: [],
  },
]
