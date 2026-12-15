// SERVER ONLY — storage for business photos.
import { createImageRepository } from "@/lib/images/image-repository"

export const { readImage, resolveImage } = createImageRepository("co_so_anh")
