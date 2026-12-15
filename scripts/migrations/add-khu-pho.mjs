// Migration: set `khuPho = "an_loc"` on every record that has no khu phố.
// Soft-deleted records are included. No other field is written and nothing is
// deleted, so it is safe to run again (e.g. after deploying, for records
// written by the old version in between).
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/add-khu-pho.mjs
// Apply (saves the three collections to backups/ first):
//   node --env-file=.env scripts/migrations/add-khu-pho.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { COLLECTIONS, connect, encode } from "./lib-khu-pho.mjs"

const DEFAULT_KHU_PHO = "an_loc"
const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.

const db = connect()

const data = []
for (const name of COLLECTIONS) {
  const snapshot = await db.collection(name).get()
  const pending = snapshot.docs.filter((doc) => !doc.get("khuPho"))
  console.log(`${name}: ${pending.length}/${snapshot.size} without khuPho`)
  data.push({ name, snapshot, pending })
}

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to add the field.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/khu-pho-backup-${Date.now()}.json`
  writeFileSync(
    backup,
    JSON.stringify(
      Object.fromEntries(
        data.map(({ name, snapshot }) => [
          name,
          Object.fromEntries(
            snapshot.docs.map((doc) => [doc.id, encode(doc.data())])
          ),
        ])
      ),
      null,
      2
    ),
    { flag: "wx" }
  )
  console.log(`Backup saved to ${backup}`)

  for (const { name, pending } of data) {
    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const batch = db.batch()
      for (const doc of pending.slice(i, i + BATCH_SIZE)) {
        // Fails instead of overwriting if the record changed since it was read.
        batch.update(
          doc.ref,
          { khuPho: DEFAULT_KHU_PHO },
          { lastUpdateTime: doc.updateTime }
        )
      }
      await batch.commit()
    }
    const after = await db.collection(name).get()
    const missing = after.docs.filter((doc) => !doc.get("khuPho"))
    console.log(
      `${name}: updated ${pending.length}; ${missing.length} still missing`
    )
  }
}
