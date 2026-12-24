import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { requireUnlock } from "@/modules/nghi-van/services/nghi-van-access"
import { resolveImages } from "@/modules/nghi-van/services/nghi-van-image-repository"
import {
  resolveLinks,
  toClientRecords,
} from "@/modules/nghi-van/services/nghi-van-links"
import { nghiVanRepository } from "@/modules/nghi-van/services/nghi-van-repository"
import { nghiVanInputSchema } from "@/modules/nghi-van/services/types/nghi-van-types"

// GET /api/nghi-van — list (any signed-in user; photos for admins only)
export const GET = withAuth(
  async (_request, { user }) =>
    ok(
      await toClientRecords(
        await nghiVanRepository.list(),
        hasAdminAccess(user)
      )
    ),
  { guard: requireUnlock }
)

// POST /api/nghi-van — create (admins only)
export const POST = withAuth(
  async (request, { actor }) => {
    const parsed = await parseBody(request, nghiVanInputSchema)
    if ("response" in parsed) return parsed.response

    const lienQuan = await resolveLinks(parsed.data.lienQuan ?? [])
    if (!lienQuan) {
      return fail("Dữ liệu không hợp lệ", 400, {
        lienQuan: ["Đối tượng liên quan không tồn tại"],
      })
    }

    const photos = parsed.data.hinhAnh ?? []
    const images = await resolveImages(
      photos.map((photo) => photo.anh),
      []
    )
    if ("response" in images) return images.response

    const record = await images.commit(() =>
      nghiVanRepository.create(
        {
          ...parsed.data,
          lienQuan,
          hinhAnh: images.ids.map((anh, i) => ({
            anh,
            ghiChu: photos[i].ghiChu,
          })),
        },
        actor
      )
    )
    return ok(record, "Đã thêm thông tin nghi vấn", 201)
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được thêm thông tin nghi vấn",
  }
)
