import { ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { requireUnlock } from "@/modules/ca-nhan/services/ca-nhan-access"
import {
  tepStorage,
  thongTinOf,
} from "@/modules/ca-nhan/services/ca-nhan-repositories"
import { oneAtATime } from "@/modules/ca-nhan/services/owned-repository"
import { thongTinInputSchema } from "@/modules/ca-nhan/services/types/thong-tin-types"

const access = { guard: requireUnlock }

// GET /api/ca-nhan/thong-tin — the user's own profile, or null
export const GET = withAuth(async (_request, { actor }) => {
  const [profile] = await thongTinOf(actor.uid).list()
  return ok(profile ?? null)
}, access)

// PUT /api/ca-nhan/thong-tin — create or replace it
export const PUT = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, thongTinInputSchema)
  if ("response" in parsed) return parsed.response

  return oneAtATime(actor.uid, async () => {
    const repository = thongTinOf(actor.uid)
    const [existing] = await repository.list()
    const image = await tepStorage.resolveImage(
      parsed.data.anhChanDung,
      existing?.anhChanDung
    )
    if ("response" in image) return image.response

    const data = { ...parsed.data, anhChanDung: image.id, ownerUid: actor.uid }
    const record = await image.commit(() =>
      existing
        ? repository.update(existing.id, data, actor)
        : repository.create(data, actor)
    )
    return ok(record, "Đã lưu thông tin cá nhân")
  })
}, access)
