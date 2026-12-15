// SERVER ONLY — send a stored photo to the browser, never cached.
import { NextResponse } from "next/server"

import { notFound } from "@/lib/api/route-helpers"

import { detectImageType } from "./image-repository"

export function imageResponse(image: Buffer | null) {
  if (!image) return notFound("Không tìm thấy hình ảnh")

  return new NextResponse(new Uint8Array(image), {
    headers: {
      "Content-Type": detectImageType(image) ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
    },
  })
}
