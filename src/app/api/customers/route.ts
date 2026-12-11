import { ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { customerRepository } from "@/modules/customers/services/customer-repository"
import { customerInputSchema } from "@/modules/customers/services/types/customer-types"

// GET /api/customers — list (any signed-in user)
export const GET = withAuth(async () => {
  const customers = await customerRepository.list()
  return ok(customers)
})

// POST /api/customers — create
export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, customerInputSchema)
  if ("response" in parsed) return parsed.response

  const customer = await customerRepository.create(parsed.data, actor)
  return ok(customer, "Đã thêm khách hàng", 201)
})
