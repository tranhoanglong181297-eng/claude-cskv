import { withAuth } from "@/lib/api/route-helpers"
import { imageResponse } from "@/lib/images/image-response"
import { requireUnlock } from "@/modules/ca-nhan/services/ca-nhan-access"
import {
  tepStorage,
  thongTinOf,
} from "@/modules/ca-nhan/services/ca-nhan-repositories"

// GET — the user's own portrait
export const GET = withAuth(
  async (_request, { actor }) => {
    const [profile] = await thongTinOf(actor.uid).list()
    return imageResponse(
      profile?.anhChanDung
        ? await tepStorage.readImage(profile.anhChanDung)
        : null
    )
  },
  { guard: requireUnlock }
)
