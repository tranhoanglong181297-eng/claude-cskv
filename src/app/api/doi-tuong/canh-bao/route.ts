import { ok, withAuth } from "@/lib/api/route-helpers"
import {
  buildExpiryAlerts,
  todayInVietnam,
} from "@/modules/doi-tuong/services/management-expiry"
import { doiTuongRepository } from "@/modules/doi-tuong/services/doi-tuong-repository"

// GET /api/doi-tuong/canh-bao — management periods ("Ma túy") that end within
// 10 days or are due. Any signed-in user, like the list of subjects itself;
// only the fields the notification needs are returned.
export const GET = withAuth(async () => {
  const today = todayInVietnam()
  const records = await doiTuongRepository.list()
  return ok({ today, alerts: buildExpiryAlerts(records, today) })
})
