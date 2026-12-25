// SERVER ONLY — storage for record photos (personal data).
//
// Kept in Firestore, not in public/ or Firebase Storage: the collections are
// closed to browsers, so the session-protected API routes are the only way to
// read them. A document is limited to 1 MiB, hence the chunks.
import { randomUUID } from "node:crypto"
import type { NextResponse } from "next/server"

import { fail } from "@/lib/api/route-helpers"
import { getAdminDb } from "@/lib/firebase/admin"
import { isMockDataMode } from "@/lib/firebase/repository"
import { HINH_ANH_DATA_URL, HINH_ANH_TYPE_ERROR } from "@/lib/image-input"

const CHUNK_BYTES = 700 * 1024
const SIGNATURES = {
  "image/png": Buffer.from("89504e470d0a1a0a", "hex"),
  "image/jpeg": Buffer.from("ffd8ff", "hex"),
}

/** The real type of the file, read from its first bytes. */
export function detectImageType(data: Buffer): string | null {
  const match = Object.entries(SIGNATURES).find(([, signature]) =>
    data.subarray(0, signature.length).equals(signature)
  )
  return match?.[0] ?? null
}

const globalForImages = globalThis as typeof globalThis & {
  __cskvMockImages?: Map<string, Buffer>
}
const mockImages = () => (globalForImages.__cskvMockImages ??= new Map())

const invalid = (message: string) => ({
  response: fail("Dữ liệu không hợp lệ", 400, {
    hinhAnh: [message],
  }) as NextResponse,
})

/** Photo storage of one module; `collection` must be closed in firestore.rules. */
export function createImageRepository(collection: string) {
  const chunkRef = (id: string, index: number) =>
    getAdminDb().collection(collection).doc(`${id}_${index}`)

  async function saveImage(data: Buffer): Promise<string> {
    const id = randomUUID()
    if (isMockDataMode()) {
      mockImages().set(id, data)
      return id
    }

    const total = Math.ceil(data.length / CHUNK_BYTES)
    const batch = getAdminDb().batch()
    for (let i = 0; i < total; i++) {
      batch.set(chunkRef(id, i), {
        data: data.subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES),
        total,
      })
    }
    await batch.commit()
    return id
  }

  async function readImage(id: string): Promise<Buffer | null> {
    if (isMockDataMode()) return mockImages().get(id) ?? null

    const first = await chunkRef(id, 0).get()
    if (!first.exists) return null
    const rest = await Promise.all(
      Array.from({ length: first.get("total") - 1 }, (_, i) =>
        chunkRef(id, i + 1).get()
      )
    )
    // A missing chunk means the file is gone, not a server error.
    if (rest.some((doc) => !doc.exists)) return null
    return Buffer.concat([first, ...rest].map((doc) => doc.get("data") as Buffer))
  }

  async function removeImage(id: string): Promise<void> {
    if (isMockDataMode()) {
      mockImages().delete(id)
      return
    }

    try {
      const first = await chunkRef(id, 0).get()
      if (!first.exists) return
      const batch = getAdminDb().batch()
      for (let i = 0; i < first.get("total"); i++) batch.delete(chunkRef(id, i))
      await batch.commit()
    } catch (error) {
      // The record is already saved; an orphaned image must not fail the request.
      console.error(`[${collection}] Failed to delete image ${id}:`, error)
    }
  }

  /**
   * Turn the submitted `hinhAnh` value into the id to save on the record.
   * `commit` runs the record write, then deletes whichever image became unused:
   * the old one on success, the new one if the write failed.
   */
  async function resolveImage(
    value: string | null | undefined,
    currentId: string | null | undefined
  ) {
    let id = value || null
    let uploadedId: string | null = null

    const upload = value?.match(HINH_ANH_DATA_URL)
    if (value && upload) {
      const data = Buffer.from(value.slice(upload[0].length), "base64")
      // The declared type is not proof: check the file content matches it.
      if (detectImageType(data) !== upload[1]) {
        return invalid(HINH_ANH_TYPE_ERROR)
      }
      id = uploadedId = await saveImage(data)
    } else if (id && id !== currentId) {
      return invalid("Hình ảnh không hợp lệ")
    }

    return {
      id,
      async commit<T>(write: () => Promise<T>): Promise<T> {
        let result: T
        try {
          result = await write()
        } catch (error) {
          if (uploadedId) await removeImage(uploadedId)
          throw error
        }
        const unused = result ? (currentId !== id ? currentId : null) : uploadedId
        if (unused) await removeImage(unused)
        return result
      },
    }
  }

  /**
   * Same as `resolveImage` for a list of photos. Each value is an id already
   * on the record (kept) or a data URL (stored now). `commit` runs the record
   * write, then deletes the photos no longer used (or, if the write failed,
   * the ones just uploaded).
   */
  async function resolveImages(
    values: readonly string[] | null | undefined,
    currentIds: readonly string[] | null | undefined
  ) {
    const current = currentIds ?? []
    const ids: string[] = []
    const uploaded: string[] = []
    const discardUploads = () => Promise.all(uploaded.map(removeImage))

    for (const value of values ?? []) {
      const upload = value.match(HINH_ANH_DATA_URL)
      if (upload) {
        const data = Buffer.from(value.slice(upload[0].length), "base64")
        // The declared type is not proof: check the file content matches it.
        if (detectImageType(data) !== upload[1]) {
          await discardUploads()
          return invalid(HINH_ANH_TYPE_ERROR)
        }
        const id = await saveImage(data)
        uploaded.push(id)
        ids.push(id)
      } else if (current.includes(value) && !ids.includes(value)) {
        ids.push(value)
      } else {
        await discardUploads()
        return invalid("Hình ảnh không hợp lệ")
      }
    }

    return {
      ids,
      async commit<T>(write: () => Promise<T>): Promise<T> {
        let result: T
        try {
          result = await write()
        } catch (error) {
          await discardUploads()
          throw error
        }
        const unused = result
          ? current.filter((id) => !ids.includes(id))
          : uploaded
        await Promise.all(unused.map(removeImage))
        return result
      },
    }
  }

  return { readImage, saveImage, removeImage, resolveImage, resolveImages }
}
