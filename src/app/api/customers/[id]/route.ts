import { notFound, ok, parseBody, withAuth } from "@/lib/api/route-helpers"
import { customerRepository } from "@/modules/customers/services/customer-repository"
import { customerUpdateSchema } from "@/modules/customers/services/types/customer-types"

type Params = { id: string }

const NOT_FOUND = "Không tìm thấy khách hàng"

// GET /api/customers/:id
export const GET = withAuth<Params>(async (_request, { params }) => {
  const customer = await customerRepository.getById(params.id)
  return customer ? ok(customer) : notFound(NOT_FOUND)
})

// PATCH /api/customers/:id
export const PATCH = withAuth<Params>(async (request, { params, actor }) => {
  const parsed = await parseBody(request, customerUpdateSchema)
  if ("response" in parsed) return parsed.response

  const customer = await customerRepository.update(params.id, parsed.data, actor)
  return customer
    ? ok(customer, "Đã cập nhật khách hàng")
    : notFound(NOT_FOUND)
})

// DELETE /api/customers/:id — soft delete
export const DELETE = withAuth<Params>(async (_request, { params, actor }) => {
  const removed = await customerRepository.remove(params.id, actor)
  return removed
    ? ok({ id: params.id }, "Đã xóa khách hàng")
    : notFound(NOT_FOUND)
})
