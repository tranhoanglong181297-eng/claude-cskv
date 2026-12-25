import { createCodeHandlers } from "@/lib/access-lock/handlers"
import { caNhanLock } from "@/modules/ca-nhan/services/ca-nhan-access"

// Every user manages only their own code; the account password is required.
export const { GET, PUT } = createCodeHandlers(caNhanLock)
