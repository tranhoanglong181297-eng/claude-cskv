// Migration: `loai` of every doi_tuong record changes from one value
// ("ma_tuy") to a list (["ma_tuy"]). Soft-deleted records are included. Records
// that already hold a list are left alone, so it is safe to run again. The app
// also reads a single value as a list, so nothing breaks before it has run.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/doi-tuong-loai-to-list.mjs
// Apply (saves the collection to backups/ first):
//   node --env-file=.env scripts/migrations/doi-tuong-loai-to-list.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { connect, encode } from "./lib-khu-pho.mjs"

const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.

const db = connect()
const snapshot = await db.collection("doi_tuong").get()
const pending = snapshot.docs.filter((doc) => !Array.isArray(doc.get("loai")))
console.log(`doi_tuong: ${pending.length}/${snapshot.size} with a single loai`)

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to convert.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/doi-tuong-loai-backup-${Date.now()}.json`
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
      const value = doc.get("loai")
      // Fails instead of overwriting if the record changed since it was read.
      batch.update(
        doc.ref,
        { loai: value ? [value] : [] },
        { lastUpdateTime: doc.updateTime }
      )
    }
    await batch.commit()
  }
  const after = await db.collection("doi_tuong").get()
  const left = after.docs.filter((doc) => !Array.isArray(doc.get("loai")))
  console.log(`Updated ${pending.length}; ${left.length} still single`)
}
