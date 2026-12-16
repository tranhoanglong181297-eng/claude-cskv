/**
 * Client service for a record collection exposed as
 * GET/POST <baseUrl> and PATCH/DELETE <baseUrl>/:id.
 */
import { api, type ApiResult } from "@/lib/api/client"

export type RecordService<T, TInput> = {
  list(): Promise<ApiResult<T[]>>
  create(input: TInput): Promise<ApiResult<T>>
  update(id: string, input: TInput): Promise<ApiResult<T>>
  remove(id: string): Promise<ApiResult<unknown>>
}

export function createRecordService<T, TInput>(
  baseUrl: string
): RecordService<T, TInput> {
  return {
    list: () => api.get<T[]>(baseUrl),
    create: (input) => api.post<T>(baseUrl, input),
    update: (id, input) => api.patch<T>(`${baseUrl}/${id}`, input),
    remove: (id) => api.delete(`${baseUrl}/${id}`),
  }
}
