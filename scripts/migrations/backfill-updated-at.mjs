// One-off migration: give every `doi_tuong` and `co_so_kinh_doanh` document an
// `updatedAt`: its `createdAt` if it has one, otherwise the time of this run.
// Soft-deleted records are included. No other field is written.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/backfill-updated-at.mjs
// Apply:
//   node --env-file=.env scripts/migrations/backfill-updated-at.mjs --apply
import { cert, initializeApp } from "firebase-admin/app"
import { Timestamp, getFirestore } from "firebase-admin/firestore"

const COLLECTIONS = ["doi_tuong", "co_so_kinh_doanh"]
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
const apply = process.argv.includes("--apply")
const now = Timestamp.now()

console.log(`Project: ${account.projectId ?? account.project_id}`)

for (const name of COLLECTIONS) {
  const snapshot = await db.collection(name).get()
  const affected = snapshot.docs.filter((doc) => !doc.get("updatedAt"))
  const withoutCreatedAt = affected.filter((doc) => !doc.get("createdAt"))

  console.log(
    `${name}: ${affected.length}/${snapshot.size} documents have no updatedAt (${withoutCreatedAt.length} of them have no createdAt either)`
  )
  if (!apply) continue

  for (let i = 0; i < affected.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const doc of affected.slice(i, i + BATCH_SIZE)) {
      batch.update(doc.ref, { updatedAt: doc.get("createdAt") || now })
    }
    await batch.commit()
  }
  console.log(`${name}: backfilled ${affected.length} documents`)
}

if (!apply) console.log("Preview only. Run again with --apply to write.")
