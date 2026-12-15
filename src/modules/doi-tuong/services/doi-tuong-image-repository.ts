// SERVER ONLY — storage for subject photos (sensitive data, admin-only route).
import { createImageRepository } from "@/lib/images/image-repository"

export const { readImage, resolveImage } =
  createImageRepository("doi_tuong_anh")
