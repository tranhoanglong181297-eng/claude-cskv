// Sign-in now requires access granted by an administrator. Accounts that have a
// role, and ADMIN_EMAIL, already have it; this grants it to existing accounts
// you name. READ THE LIST FIRST: do not grant accounts you do not recognise.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/grant-access.mjs
// Grant:
//   node --env-file=.env scripts/migrations/grant-access.mjs a@x.vn b@x.vn
import { getAuth } from "firebase-admin/auth"

import { connect } from "./lib-khu-pho.mjs"

const ACCESS_CLAIM = "cskv" // Keep in sync with src/lib/auth/access-claim.ts.

const db = connect()
const auth = getAuth()
const wanted = new Set(process.argv.slice(2).map((email) => email.toLowerCase()))
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()

const assignments = await db.collection("users_roles").get()
const withRole = new Set(assignments.docs.map((doc) => doc.get("uid")))

let pageToken
do {
  const page = await auth.listUsers(1000, pageToken)
  for (const user of page.users) {
    const email = user.email?.toLowerCase()
    if (wanted.delete(email)) {
      await auth.setCustomUserClaims(user.uid, {
        ...user.customClaims,
        [ACCESS_CLAIM]: true,
      })
      console.log(`GRANTED  ${email}`)
      continue
    }
    const allowed =
      email === adminEmail ||
      withRole.has(user.uid) ||
      user.customClaims?.[ACCESS_CLAIM] === true
    const providers = user.providerData.map((p) => p.providerId).join(",")
    console.log(
      `${allowed ? "ok     " : "BLOCKED"}  ${email ?? user.uid}  [${providers}]  created ${user.metadata.creationTime}${user.disabled ? "  (disabled)" : ""}`
    )
  }
  pageToken = page.pageToken
} while (pageToken)

for (const email of wanted) console.log(`NOT FOUND  ${email}`)
