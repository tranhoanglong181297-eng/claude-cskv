// One-off migration: delete the retired `ngayBatDau` field from `doi_tuong`.
// Soft-deleted records are included. No other field is written, and
// `audit_logs` entries are left as they are.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/remove-doi-tuong-ngay-bat-dau.mjs
// Apply (saves the old values to a backup file first):
//   node --env-file=.env scripts/migrations/remove-doi-tuong-ngay-bat-dau.mjs --apply
import { writeFileSync } from "node:fs"

import { cert, initializeApp } from "firebase-admin/app"
import { FieldValue, getFirestore } from "firebase-admin/firestore"

const COLLECTION = "doi_tuong"
const FIELD = "ngayBatDau"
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

const snapshot = await db.collection(COLLECTION).get()
const affected = snapshot.docs.filter((doc) => doc.get(FIELD) !== undefined)

console.log(`Project: ${account.projectId ?? account.project_id}`)
console.log(
  `${affected.length}/${snapshot.size} documents in ${COLLECTION} have ${FIELD}`
)

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to delete the field.")
} else if (affected.length > 0) {
  const backup = `${COLLECTION}-${FIELD}-backup-${Date.now()}.json`
  writeFileSync(
    backup,
    JSON.stringify(
      Object.fromEntries(affected.map((doc) => [doc.id, doc.get(FIELD)])),
      null,
      2
    ),
    { flag: "wx" }
  )
  console.log(`Old values saved to ${backup}`)

  for (let i = 0; i < affected.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const doc of affected.slice(i, i + BATCH_SIZE)) {
      batch.update(doc.ref, { [FIELD]: FieldValue.delete() })
    }
    await batch.commit()
  }
  console.log(`Removed ${FIELD} from ${affected.length} documents`)
}
