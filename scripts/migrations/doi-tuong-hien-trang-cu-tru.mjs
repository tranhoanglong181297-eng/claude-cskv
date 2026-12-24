// Migration: every doi_tuong record gets the new required field
// "hienTrangCuTru" = "co_mat" ("Có mặt"). Nothing else is touched: no other
// field, not even updatedAt/updatedBy. Soft-deleted records are included.
// Records that already hold a valid value are left alone, so it is safe to run
// again (and never overwrites a value chosen after the field was introduced).
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/doi-tuong-hien-trang-cu-tru.mjs
// Apply (saves the whole collection to backups/ first):
//   node --env-file=.env scripts/migrations/doi-tuong-hien-trang-cu-tru.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { connect, encode } from "./lib-khu-pho.mjs"

const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.
const FIELD = "hienTrangCuTru"
const VALID = ["co_mat", "khong_co_mat_dia_phuong"]
const DEFAULT = "co_mat"

const db = connect()
const snapshot = await db.collection("doi_tuong").get()
const pending = snapshot.docs.filter((doc) => !VALID.includes(doc.get(FIELD)))
console.log(
  `doi_tuong: ${snapshot.size} records, ${pending.length} without a valid "${FIELD}"`
)

if (!process.argv.includes("--apply")) {
  console.log(`Preview only. Run again with --apply to set "${DEFAULT}".`)
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/doi-tuong-hien-trang-cu-tru-backup-${Date.now()}.json`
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
      batch.update(doc.ref, { [FIELD]: DEFAULT }, { lastUpdateTime: doc.updateTime })
    }
    await batch.commit()
  }

  const after = await db.collection("doi_tuong").get()
  const present = after.docs.filter((doc) => doc.get(FIELD) === DEFAULT)
  const invalid = after.docs.filter((doc) => !VALID.includes(doc.get(FIELD)))
  // Every other field must be exactly as before.
  const before = new Map(snapshot.docs.map((doc) => [doc.id, doc.data()]))
  const changed = after.docs.filter((doc) => {
    const { [FIELD]: _added, ...rest } = doc.data()
    const { [FIELD]: _old, ...old } = before.get(doc.id) ?? {}
    return JSON.stringify(encode(rest)) !== JSON.stringify(encode(old))
  })
  console.log(
    `Total ${after.size}; "${DEFAULT}": ${present.length}; without a valid value: ${invalid.length} (expected 0); records differing in other fields: ${changed.length} (expected 0)`
  )
}
