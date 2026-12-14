// One-off migration: copy `diaChi` into `noiOHienTai` on `doi_tuong`.
// Soft-deleted records are included. A non-empty `noiOHienTai` is never
// overwritten and `diaChi` is kept, so it is safe to run again (e.g. after
// deploying, for records written by the old version in between).
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/copy-doi-tuong-dia-chi.mjs
// Apply (saves the whole collection to backups/ first):
//   node --env-file=.env scripts/migrations/copy-doi-tuong-dia-chi.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { cert, initializeApp } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"

const COLLECTION = "doi_tuong"
const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.

function credentials() {
  const {
    FIREBASE_ADMIN_PROJECT_ID: projectId,
    FIREBASE_ADMIN_CLIENT_EMAIL: clientEmail,
    FIREBASE_ADMIN_PRIVATE_KEY: privateKey,
    FIREBASE_SERVICE_ACCOUNT_KEY: json,
  } = process.env

  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    }
  }
  if (json) return JSON.parse(json)
  throw new Error("Missing Firebase Admin credentials")
}

const account = credentials()
initializeApp({ credential: cert(account) })
const db = getFirestore()

const filled = (value) => typeof value === "string" && value.trim() !== ""

const snapshot = await db.collection(COLLECTION).get()
const pending = snapshot.docs.filter(
  (doc) => filled(doc.get("diaChi")) && !filled(doc.get("noiOHienTai"))
)
const neither = snapshot.docs.filter(
  (doc) => !filled(doc.get("diaChi")) && !filled(doc.get("noiOHienTai"))
)

console.log(`Project: ${account.projectId ?? account.project_id}`)
console.log(`${snapshot.size} documents in ${COLLECTION}`)
console.log(`${pending.length} to copy, ${neither.length} without any address`)

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to copy the field.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/${COLLECTION}-backup-${Date.now()}.json`
  writeFileSync(
    backup,
    JSON.stringify(
      Object.fromEntries(snapshot.docs.map((doc) => [doc.id, doc.data()])),
      null,
      2
    ),
    { flag: "wx" }
  )
  console.log(`Backup of ${snapshot.size} documents saved to ${backup}`)

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const doc of pending.slice(i, i + BATCH_SIZE)) {
      // Fails instead of overwriting if the record changed since it was read.
      batch.update(
        doc.ref,
        { noiOHienTai: doc.get("diaChi") },
        { lastUpdateTime: doc.updateTime }
      )
    }
    await batch.commit()
  }

  const after = await db.collection(COLLECTION).get()
  const missing = after.docs.filter(
    (doc) => filled(doc.get("diaChi")) && !filled(doc.get("noiOHienTai"))
  )
  console.log(`Copied ${pending.length}; ${missing.length} still missing`)
}
