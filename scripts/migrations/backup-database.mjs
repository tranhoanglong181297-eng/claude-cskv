// Full read-only backup of Firestore (every collection and subcollection) to
// backups/ (gitignored: it contains personal data). Timestamps and binary
// data (photo chunks) are kept in a restorable form.
//
//   node --env-file=.env scripts/migrations/backup-database.mjs
import { mkdirSync, writeFileSync } from "node:fs"

import { connect, encode } from "./lib-khu-pho.mjs"

const db = connect()
const backup = {}
const counts = {}

/** Like `encode`, plus Buffers as { __bytes: base64 }. */
function encodeValue(value) {
  if (Buffer.isBuffer(value)) return { __bytes: value.toString("base64") }
  if (Array.isArray(value)) return value.map(encodeValue)
  if (value?.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, encodeValue(item)])
    )
  }
  return encode(value)
}

async function dump(collection) {
  const snapshot = await collection.get()
  counts[collection.path] = snapshot.size
  const docs = (backup[collection.path] = {})
  for (const doc of snapshot.docs) {
    docs[doc.id] = encodeValue(doc.data())
    for (const sub of await doc.ref.listCollections()) await dump(sub)
  }
}

for (const collection of await db.listCollections()) await dump(collection)

mkdirSync("backups", { recursive: true })
const file = `backups/full-backup-${Date.now()}.json`
writeFileSync(file, JSON.stringify(backup))
console.log(counts)
console.log(`Saved ${file}`)
