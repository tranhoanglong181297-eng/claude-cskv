// SERVER ONLY — storage for the photos (sensitive, admin-only route).
import { createImageRepository } from "@/lib/images/image-repository"

export const { readImage, resolveImages } = createImageRepository("pandora_anh")
