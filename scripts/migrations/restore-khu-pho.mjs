// Undo helper for add-khu-pho.mjs, using its backup file. It never deletes a
// document and never overwrites one that exists.
//   * documents that are missing now are re-created from the backup
//   * with --remove-field, `khuPho` is removed from documents that did not
//     have it when the backup was taken
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/restore-khu-pho.mjs <backup.json>
// Apply: add --apply (and --remove-field to also undo the new field).
import { readFileSync } from "node:fs"

import { FieldValue } from "firebase-admin/firestore"

import { COLLECTIONS, connect, decode } from "./lib-khu-pho.mjs"

const args = process.argv.slice(2)
const file = args.find((arg) => !arg.startsWith("--"))
if (!file) throw new Error("Usage: restore-khu-pho.mjs <backup.json>")
const apply = args.includes("--apply")
const removeField = args.includes("--remove-field")

const backup = JSON.parse(readFileSync(file, "utf8"))
const db = connect()

for (const name of COLLECTIONS) {
  const saved = backup[name] ?? {}
  const snapshot = await db.collection(name).get()
  const current = new Map(snapshot.docs.map((doc) => [doc.id, doc]))

  const missing = Object.keys(saved).filter((id) => !current.has(id))
  const added = removeField
    ? snapshot.docs.filter(
        (doc) =>
          saved[doc.id] &&
          !saved[doc.id].khuPho &&
          doc.get("khuPho") !== undefined
      )
    : []
  console.log(
    `${name}: ${missing.length} to re-create, ${added.length} to remove khuPho from`
  )
  if (!apply) continue

  for (const id of missing) {
    await db.collection(name).doc(id).create(decode(saved[id]))
  }
  for (const doc of added) {
    await doc.ref.update({ khuPho: FieldValue.delete() })
  }
}

if (!apply) console.log("Preview only. Run again with --apply.")
