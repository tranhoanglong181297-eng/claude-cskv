// SERVER ONLY — used by src/app/api/customers/**.
import { createRepository } from "@/lib/firebase/repository"

import { customerMockData } from "./customer-mock-data"
import type { Customer } from "./types/customer-types"

export const CUSTOMERS_COLLECTION = "customers"

export const customerRepository = createRepository<Customer>({
  collection: CUSTOMERS_COLLECTION,
  mockData: () => structuredClone(customerMockData),
})
