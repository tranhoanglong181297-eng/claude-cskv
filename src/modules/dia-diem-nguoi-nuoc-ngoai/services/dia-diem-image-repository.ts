// SERVER ONLY — storage for place photos.
import { createImageRepository } from "@/lib/images/image-repository"

export const { readImage, resolveImage } = createImageRepository("dia_diem_anh")
