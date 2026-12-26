// SERVER ONLY — used by src/app/api/ca-nhan/**.
import { createImageRepository } from "@/lib/images/image-repository"

import { createOwnedRepository } from "./owned-repository"
import type { BangCap } from "./types/bang-cap-types"
import type { CongTac } from "./types/cong-tac-types"
import type { GiaDinh } from "./types/gia-dinh-types"
import type { KhenThuong } from "./types/khen-thuong-types"
import {
  DANH_MUC_MAC_DINH,
  type DanhMuc,
  type DanhMucInput,
  type KeKhai,
} from "./types/tai-san-types"
import type { ThangCap } from "./types/thang-cap-types"
import type { ThongTin } from "./types/thong-tin-types"
import type { XepLoai } from "./types/xep-loai-types"

/** One record per user. */
export const thongTinOf = createOwnedRepository<ThongTin>("ca_nhan_thong_tin")
/** One record per user. */
export const danhMucOf = createOwnedRepository<DanhMuc>("ca_nhan_danh_muc")

export const congTacOf = createOwnedRepository<CongTac>("ca_nhan_cong_tac")
/** One record per user and year. */
export const xepLoaiOf = createOwnedRepository<XepLoai>("ca_nhan_xep_loai")
export const thangCapOf = createOwnedRepository<ThangCap>("ca_nhan_thang_cap")
export const bangCapOf = createOwnedRepository<BangCap>("ca_nhan_bang_cap")
export const khenThuongOf =
  createOwnedRepository<KhenThuong>("ca_nhan_khen_thuong")
export const keKhaiOf = createOwnedRepository<KeKhai>("ca_nhan_tai_san")
export const giaDinhOf = createOwnedRepository<GiaDinh>("ca_nhan_gia_dinh")

/** Portraits and attachments. */
export const tepStorage = createImageRepository("ca_nhan_tep")

export async function readDanhMuc(uid: string): Promise<DanhMucInput> {
  const [saved] = await danhMucOf(uid).list()
  return saved
    ? { nhomTaiSan: saved.nhomTaiSan, loaiKeKhai: saved.loaiKeKhai }
    : DANH_MUC_MAC_DINH
}
