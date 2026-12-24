import {
  fail,
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
} from "@/lib/api/route-helpers"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { requireUnlock } from "@/modules/nghi-van/services/nghi-van-access"
import { resolveImages } from "@/modules/nghi-van/services/nghi-van-image-repository"
import {
  resolveLinks,
  toClientRecords,
} from "@/modules/nghi-van/services/nghi-van-links"
import { nghiVanRepository } from "@/modules/nghi-van/services/nghi-van-repository"
import {
  nghiVanInputSchema,
  nghiVanUpdateSchema,
} from "@/modules/nghi-van/services/types/nghi-van-types"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy thông tin nghi vấn"

// GET /api/nghi-van/:id (photos for admins only)
export const GET = withAuth<Params>(
  async (_request, { params, user }) => {
    const record = await nghiVanRepository.getById(params.id)
    if (!record) return notFound(NOT_FOUND)
    const [result] = await toClientRecords([record], hasAdminAccess(user))
    return ok(result)
  },
  { guard: requireUnlock }
)

// PATCH /api/nghi-van/:id (admins only)
export const PATCH = withAuth<Params>(
  async (request, { params, actor }) => {
    const parsed = await parseBody(request, nghiVanUpdateSchema)
    if ("response" in parsed) return parsed.response

    const existing = await nghiVanRepository.getById(params.id)
    if (!existing) return notFound(NOT_FOUND)

    // Validate the record as it will look after the update. Saved photos are
    // ids, which the schema accepts.
    const merged = validate(
      { ...existing, ...parsed.data },
      nghiVanInputSchema
    )
    if ("response" in merged) return merged.response

    const lienQuan = await resolveLinks(
      merged.data.lienQuan ?? [],
      existing.lienQuan
    )
    if (!lienQuan) {
      return fail("Dữ liệu không hợp lệ", 400, {
        lienQuan: ["Đối tượng liên quan không tồn tại"],
      })
    }

    const photos = merged.data.hinhAnh ?? []
    const images = await resolveImages(
      photos.map((photo) => photo.anh),
      existing.hinhAnh?.map((photo) => photo.anh)
    )
    if ("response" in images) return images.response

    const record = await images.commit(() =>
      nghiVanRepository.update(
        params.id,
        {
          ...merged.data,
          lienQuan,
          hinhAnh: images.ids.map((anh, i) => ({
            anh,
            ghiChu: photos[i].ghiChu,
          })),
        },
        actor
      )
    )
    return record
      ? ok(record, "Đã cập nhật thông tin nghi vấn")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được sửa thông tin nghi vấn",
  }
)

// DELETE /api/nghi-van/:id — soft delete (admins only). Linked "Đối tượng"
// records are not touched.
export const DELETE = withAuth<Params>(
  async (_request, { params, actor }) => {
    const removed = await nghiVanRepository.remove(params.id, actor)
    return removed
      ? ok({ id: params.id }, "Đã xóa thông tin nghi vấn")
      : notFound(NOT_FOUND)
  },
  {
    authorize: hasAdminAccess,
    guard: requireUnlock,
    forbiddenMessage: "Chỉ quản trị viên mới được xóa thông tin nghi vấn",
  }
)
