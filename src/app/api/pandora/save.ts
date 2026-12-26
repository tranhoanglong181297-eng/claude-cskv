// Create and update share every check; `existing` is set for an update.
import type { NextResponse } from "next/server"

import { fail } from "@/lib/api/route-helpers"
import type { Actor } from "@/lib/firebase/repository"
import { todayInVietnam } from "@/modules/doi-tuong/services/management-expiry"
import { caseState } from "@/modules/pandora/services/pandora-case"
import { resolveImages } from "@/modules/pandora/services/pandora-image-repository"
import {
  pandoraRepository,
  withEntryAuthors,
} from "@/modules/pandora/services/pandora-repository"
import {
  APPROVED_FIELDS,
  isCaseProfile,
  type Pandora,
  type PandoraInput,
} from "@/modules/pandora/services/types/pandora-types"

/** Why this update of the saved profile is refused, or null. */
function checkCaseUpdate(
  input: PandoraInput,
  existing: Pandora
): NextResponse | null {
  if (isCaseProfile(input) !== isCaseProfile(existing)) {
    return fail("Dữ liệu không hợp lệ", 400, {
      loaiHoSo: ["Không thể đổi loại hồ sơ sau khi đã lưu"],
    })
  }
  const state = caseState(existing, todayInVietnam())
  if (!state) return null
  if (state !== "dang_mo") {
    return fail(
      {
        cho_duyet: "Hồ sơ đang chờ phê duyệt, chưa thể sửa",
        den_han: "Hồ sơ đã đến hạn rà soát, cần gia hạn trước khi sửa",
        da_dong: "Hồ sơ đã đóng, không thể sửa",
      }[state],
      409
    )
  }
  const changed = APPROVED_FIELDS.filter((name) => input[name] !== existing[name])
  return changed.length === 0
    ? null
    : fail(
        "Không thể sửa thông tin đã phê duyệt. Hãy đóng hồ sơ và tạo hồ sơ mới.",
        409,
        Object.fromEntries(
          changed.map((name) => [name, ["Không thể sửa sau khi phê duyệt"]])
        )
      )
}

export async function saveProfile(
  input: PandoraInput,
  actor: Actor,
  existing?: Pandora
): Promise<{ record: Pandora | null } | { response: NextResponse }> {
  const isCase = isCaseProfile(input)
  if (existing) {
    const rejection = checkCaseUpdate(input, existing)
    if (rejection) return { response: rejection }
  } else if (isCase) {
    if (!input.ngayRaSoat || input.ngayRaSoat <= todayInVietnam()) {
      return {
        response: fail("Dữ liệu không hợp lệ", 400, {
          ngayRaSoat: ["Ngày rà soát phải sau hôm nay"],
        }),
      }
    }
  }

  // Only a link the profile already has is kept.
  const [link] = existing?.doiTuong ?? []
  const doiTuong = input.doiTuong?.flatMap(({ doiTuongId, ten }) => {
    if (doiTuongId && doiTuongId === link?.doiTuongId) {
      return [{ doiTuongId, ten: ten || link.ten }]
    }
    return ten ? [{ doiTuongId: "", ten }] : []
  })

  const photos = input.hinhAnh ?? []
  const images = await resolveImages(
    photos.map((photo) => photo.anh),
    existing?.hinhAnh?.map((photo) => photo.anh)
  )
  if ("response" in images) return images

  const data = {
    ...input,
    ...(isCase ? {} : { soVuViec: undefined, vaiTro: undefined }),
    // Neither the kind nor the approval changes through a save.
    ...(existing
      ? { loaiHoSo: existing.loaiHoSo }
      : isCase
        ? { trangThai: "cho_duyet" as const, lichSu: [] }
        : {}),
    doiTuong,
    hinhAnh: images.ids.map((anh, i) => ({ ...photos[i], anh })),
    dienBien: withEntryAuthors(input.dienBien, existing?.dienBien, actor),
  }
  const record = await images.commit(() =>
    existing
      ? pandoraRepository.update(existing.id, data, actor)
      : pandoraRepository.create(data, actor)
  )
  return { record }
}
