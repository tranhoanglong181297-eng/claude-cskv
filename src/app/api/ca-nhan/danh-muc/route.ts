import { fail, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { requireUnlock } from "@/modules/ca-nhan/services/ca-nhan-access"
import {
  danhMucOf,
  keKhaiOf,
  readDanhMuc,
} from "@/modules/ca-nhan/services/ca-nhan-repositories"
import { oneAtATime } from "@/modules/ca-nhan/services/owned-repository"
import { danhMucInputSchema } from "@/modules/ca-nhan/services/types/tai-san-types"

const access = { guard: requireUnlock }

// GET /api/ca-nhan/danh-muc — the user's asset groups and declaration types
export const GET = withAuth(
  async (_request, { actor }) => ok(await readDanhMuc(actor.uid)),
  access
)

// PUT /api/ca-nhan/danh-muc — replace both lists
export const PUT = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, danhMucInputSchema)
  if ("response" in parsed) return parsed.response

  return oneAtATime(actor.uid, async () => {
    const [current, records] = await Promise.all([
      readDanhMuc(actor.uid),
      keKhaiOf(actor.uid).list(),
    ])
    // An entry still used by a declaration may be renamed, not removed.
    const removedInUse = (
      key: "nhomTaiSan" | "loaiKeKhai",
      used: string[]
    ) =>
      current[key].find(
        (item) =>
          used.includes(item.value) &&
          !parsed.data[key].some((kept) => kept.value === item.value)
      )
    const nhom = removedInUse(
      "nhomTaiSan",
      records.flatMap((record) => (record.taiSan ?? []).map((t) => t.nhom))
    )
    const loai = removedInUse(
      "loaiKeKhai",
      records.map((record) => record.loaiKeKhai)
    )
    const blocked = nhom ?? loai
    if (blocked) {
      return fail(
        `Không thể xóa “${blocked.label}” vì đang được dùng trong bản kê khai`,
        409
      )
    }

    const repository = danhMucOf(actor.uid)
    const [saved] = await repository.list()
    const data = { ...parsed.data, ownerUid: actor.uid }
    if (saved) await repository.update(saved.id, data, actor)
    else await repository.create(data, actor)
    return ok(parsed.data, "Đã lưu danh mục")
  })
}, access)
