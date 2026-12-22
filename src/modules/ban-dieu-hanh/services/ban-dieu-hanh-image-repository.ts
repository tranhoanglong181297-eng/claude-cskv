// SERVER ONLY — storage for BĐH photos (personal data, admin-only route).
import { createImageRepository } from "@/lib/images/image-repository"

export const { readImage, resolveImages } =
  createImageRepository("ban_dieu_hanh_anh")
