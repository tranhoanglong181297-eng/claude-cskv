// Migration: "Diện quản lý" of every doi_tuong record changes from one value
// ("sau_cai", with its period in dienQuanLyTuNgay / dienQuanLyDenNgay /
// soQuyetDinh) to a list of entries:
//   dienQuanLy: [{ dienQuanLy, tuNgay, denNgay, soQuyetDinh }]
// and the three old fields are removed. Soft-deleted records are included.
// Records that already hold a list are left alone, so it is safe to run again.
// The app also reads the old shape as a list of one entry, so nothing breaks
// before it has run. A record with period fields but NO category (orphans) is
// left untouched and reported, so no data is lost.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/doi-tuong-dien-quan-ly-to-list.mjs
// Apply (saves the whole collection to backups/ first):
//   node --env-file=.env scripts/migrations/doi-tuong-dien-quan-ly-to-list.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { FieldValue } from "firebase-admin/firestore"

import { connect, encode } from "./lib-khu-pho.mjs"

const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.
const OLD_FIELDS = ["dienQuanLyTuNgay", "dienQuanLyDenNgay", "soQuyetDinh"]

const text = (value) => (typeof value === "string" && value ? value : null)

function convert(doc) {
  const value = doc.get("dienQuanLy")
  const entries = value
    ? [
        {
          dienQuanLy: value,
          tuNgay: text(doc.get("dienQuanLyTuNgay")),
          denNgay: text(doc.get("dienQuanLyDenNgay")),
          soQuyetDinh: text(doc.get("soQuyetDinh")),
        },
      ]
    : []
  const patch = { dienQuanLy: entries }
  for (const field of OLD_FIELDS) patch[field] = FieldValue.delete()
  return patch
}

const db = connect()
const snapshot = await db.collection("doi_tuong").get()
const pending = snapshot.docs.filter(
  (doc) => typeof doc.get("dienQuanLy") === "string"
)
const orphans = snapshot.docs.filter(
  (doc) =>
    typeof doc.get("dienQuanLy") !== "string" &&
    !Array.isArray(doc.get("dienQuanLy")) &&
    OLD_FIELDS.some((field) => text(doc.get(field)))
)
const withValue = pending.filter((doc) => doc.get("dienQuanLy")).length
console.log(
  `doi_tuong: ${snapshot.size} records, ${pending.length} with the old single value (${withValue} with a category)`
)
if (orphans.length > 0) {
  console.log(
    `Warning: ${orphans.length} records have period fields but no category; they are NOT changed: ${orphans.map((doc) => doc.id).join(", ")}`
  )
}

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to convert.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/doi-tuong-dien-quan-ly-backup-${Date.now()}.json`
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
  console.log(`Backup saved to ${backup}`)

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const doc of pending.slice(i, i + BATCH_SIZE)) {
      // Fails instead of overwriting if the record changed since it was read.
      batch.update(doc.ref, convert(doc), { lastUpdateTime: doc.updateTime })
    }
    await batch.commit()
  }

  const after = await db.collection("doi_tuong").get()
  const left = after.docs.filter(
    (doc) => typeof doc.get("dienQuanLy") === "string"
  )
  const converted = after.docs.filter(
    (doc) =>
      Array.isArray(doc.get("dienQuanLy")) && doc.get("dienQuanLy").length > 0
  )
  console.log(
    `Updated ${pending.length}; ${left.length} still single; ${converted.length} records now hold a list with entries`
  )
}
