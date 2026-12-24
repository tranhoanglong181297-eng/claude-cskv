// Migration: every doi_tuong record gets the new field "soDienThoai" (phone
// numbers, [{ so, ghiChu }]) as an empty list. Nothing else is touched: no
// other field, not even updatedAt/updatedBy. Soft-deleted records are
// included. Records that already have the field are left alone, so it is safe
// to run again. The app also reads a missing field as "no numbers", so
// nothing breaks before this has run.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/doi-tuong-so-dien-thoai.mjs
// Apply (saves the whole collection to backups/ first):
//   node --env-file=.env scripts/migrations/doi-tuong-so-dien-thoai.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { connect, encode } from "./lib-khu-pho.mjs"

const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.

const db = connect()
const snapshot = await db.collection("doi_tuong").get()
const pending = snapshot.docs.filter((doc) => doc.get("soDienThoai") === undefined)
console.log(
  `doi_tuong: ${snapshot.size} records, ${pending.length} without "soDienThoai"`
)

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to add the field.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/doi-tuong-so-dien-thoai-backup-${Date.now()}.json`
  writeFileSync(
    backup,
    JSON.stringify(
      Object.fromEntries(
        snapshot.docs.map((doc) => [doc.id, encode(doc.data())])
      ),
      null,
      2
    ),
    { flag: "wx" }
  )
  console.log(`Backup saved to ${backup} (${snapshot.size} records)`)

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const doc of pending.slice(i, i + BATCH_SIZE)) {
      // Fails instead of overwriting if the record changed since it was read.
      batch.update(
        doc.ref,
        { soDienThoai: [] },
        { lastUpdateTime: doc.updateTime }
      )
    }
    await batch.commit()
  }

  const after = await db.collection("doi_tuong").get()
  const missing = after.docs.filter((doc) => doc.get("soDienThoai") === undefined)
  // Every other field must be exactly as before.
  const changed = after.docs.filter((doc) => {
    const { soDienThoai: _added, ...rest } = doc.data()
    const before = snapshot.docs.find((item) => item.id === doc.id)?.data()
    return JSON.stringify(encode(rest)) !== JSON.stringify(encode(before))
  })
  console.log(
    `Updated ${pending.length}; ${missing.length} still without the field; ${changed.length} records differ in other fields (expected 0)`
  )
}
