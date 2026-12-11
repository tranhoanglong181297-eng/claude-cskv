/**
 * Client-side customer service: talks to the internal API routes
 * (src/app/api/customers/**). Data is persisted by the server
 * (Firestore via Admin SDK, or the in-memory mock store in mock mode).
 */
import { api, type ApiResult } from "@/lib/api/client"

import type {
  Customer,
  CustomerInput,
  CustomerUpdate,
} from "./types/customer-types"

const BASE_URL = "/api/customers"

/** Pick the writable fields from a full customer object. */
export function toCustomerInput(customer: Customer): CustomerInput {
  return {
    fullName: customer.fullName,
    email: customer.email,
    phoneNumber: customer.phoneNumber,
    serviceName: customer.serviceName,
    status: customer.status,
    priority: customer.priority,
  }
}

export function getCustomers(): Promise<ApiResult<Customer[]>> {
  return api.get<Customer[]>(BASE_URL)
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  const { data } = await api.post<Customer>(BASE_URL, input)
  return data
}

export async function updateCustomer(
  id: string,
  patch: CustomerUpdate
): Promise<Customer> {
  const { data } = await api.patch<Customer>(`${BASE_URL}/${id}`, patch)
  return data
}

export async function deleteCustomer(id: string): Promise<void> {
  await api.delete(`${BASE_URL}/${id}`)
}

export async function seedCustomers(): Promise<ApiResult<Customer[]>> {
  return api.post<Customer[]>(`${BASE_URL}/seed`)
}

/**
 * Compute statistics from a list of customers.
 */
export function getCustomerStats(customers: Customer[]) {
  const total = customers.length

  return {
    total,
    new: customers.filter((c) => c.status === "new").length,
    inProgress: customers.filter((c) => c.status === "in progress").length,
    converted: customers.filter((c) => c.status === "converted").length,
  }
}
