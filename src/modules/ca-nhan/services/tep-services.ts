// SERVER ONLY — attachments of the personal records.
import { NextResponse } from "next/server"

import { fail, notFound } from "@/lib/api/route-helpers"

import { tepStorage } from "./ca-nhan-repositories"
import {
  TEP_MAX_BYTES,
  TEP_SIZE_ERROR,
  TEP_TYPE_ERROR,
  tepType,
  type TepDinhKem,
  type TepInput,
} from "./types/tep-types"

/**
 * Turn the submitted files into the list to save: files already on the record
 * are kept, new ones are stored now. `commit` runs the record write, then
 * deletes the files no longer used (or, if it failed, the new ones).
 */
export async function resolveTep(
  values: TepInput[] | undefined,
  current: TepDinhKem[] = []
) {
  const files: TepDinhKem[] = []
  const uploads: { index: number; data: Buffer }[] = []

  for (const value of values ?? []) {
    if (value.duLieu === undefined) {
      const saved = current.find((tep) => tep.id === value.id)
      if (!saved || files.includes(saved)) return invalid("Tệp không hợp lệ")
      files.push(saved)
      continue
    }
    const data = Buffer.from(value.duLieu, "base64")
    // The name is not proof: check the content too.
    const type = tepType(value.ten)
    if (!type?.signature.every((byte, i) => data[i] === byte)) {
      return invalid(`${value.ten}: ${TEP_TYPE_ERROR}`)
    }
    if (data.length > TEP_MAX_BYTES) {
      return invalid(`${value.ten}: ${TEP_SIZE_ERROR}`)
    }
    uploads.push({ index: files.length, data })
    files.push({ id: "", ten: value.ten, kichThuoc: data.length })
  }

  const stored: string[] = []
  const removeAll = (ids: string[]) =>
    Promise.all(ids.map(tepStorage.removeImage))
  try {
    for (const { index, data } of uploads) {
      const id = await tepStorage.saveImage(data)
      stored.push(id)
      files[index].id = id
    }
  } catch (error) {
    await removeAll(stored)
    throw error
  }

  return {
    files,
    async commit<R>(write: () => Promise<R>): Promise<R> {
      let result: R
      try {
        result = await write()
      } catch (error) {
        await removeAll(stored)
        throw error
      }
      await removeAll(
        result
          ? current.filter((tep) => !files.includes(tep)).map((tep) => tep.id)
          : stored
      )
      return result
    },
  }
}

const invalid = (message: string) => ({
  response: fail("Dữ liệu không hợp lệ", 400, { tepDinhKem: [message] }),
})

/** Send a file as a download, never cached. */
export async function tepResponse(tep: TepDinhKem | undefined) {
  const data = tep ? await tepStorage.readImage(tep.id) : null
  if (!tep || !data) return notFound("Không tìm thấy tệp đính kèm")
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": tepType(tep.ten)?.mime ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(tep.ten).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
