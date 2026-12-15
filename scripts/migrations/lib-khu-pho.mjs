// Shared by the khu-pho migration and restore scripts.
import { cert, initializeApp } from "firebase-admin/app"
import { getFirestore, Timestamp } from "firebase-admin/firestore"

export const COLLECTIONS = ["doi_tuong", "co_so_kinh_doanh", "thong_ke_dan_cu"]

export function connect() {
  const {
    FIREBASE_ADMIN_PROJECT_ID: projectId,
    FIREBASE_ADMIN_CLIENT_EMAIL: clientEmail,
    FIREBASE_ADMIN_PRIVATE_KEY: privateKey,
    FIREBASE_SERVICE_ACCOUNT_KEY: json,
  } = process.env

  let account
  if (projectId && clientEmail && privateKey) {
    account = {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    }
  } else if (json) {
    account = JSON.parse(json)
  } else {
    throw new Error("Missing Firebase Admin credentials")
  }

  initializeApp({ credential: cert(account) })
  console.log(`Project: ${account.projectId ?? account.project_id}`)
  return getFirestore()
}

/** JSON-safe copy that keeps Firestore timestamps restorable. */
export function encode(value) {
  if (value instanceof Timestamp) {
    return { __timestamp: [value.seconds, value.nanoseconds] }
  }
  if (Array.isArray(value)) return value.map(encode)
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, encode(item)])
    )
  }
  return value
}

export function decode(value) {
  if (Array.isArray(value)) return value.map(decode)
  if (value && typeof value === "object") {
    if (value.__timestamp) return new Timestamp(...value.__timestamp)
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, decode(item)])
    )
  }
  return value
}
