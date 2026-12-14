import { NextResponse } from "next/server"

import { notFound, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import {
  detectImageType,
  readImage,
} from "@/modules/doi-tuong/services/doi-tuong-image-repository"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

// GET /api/doi-tuong/:id/hinh-anh — sensitive: admins only, never cached
export const GET = withAuth<{ id: string }>(
  async (_request, { params }) => {
    const record = await doiTuongRepository.getById(params.id)
    const image = record?.hinhAnh ? await readImage(record.hinhAnh) : null
    if (!image) return notFound("Không tìm thấy hình ảnh")

    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": detectImageType(image) ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    })
  },
  {
    authorize: hasAdminAccess,
    forbiddenMessage: "Chỉ quản trị viên mới được xem hình ảnh đối tượng",
  }
)
