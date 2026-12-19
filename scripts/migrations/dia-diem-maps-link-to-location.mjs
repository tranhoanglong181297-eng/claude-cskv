// Migration: the Google Maps link (`linkMaps`) of every dia_diem_nguoi_nuoc_ngoai
// record becomes a map location (`viDo` / `kinhDo`), as in co_so_kinh_doanh.
// Only full links that carry coordinates can be converted; short links
// (maps.app.goo.gl) are listed and left untouched. `linkMaps` is kept, so
// nothing is lost. Records that already have `viDo` are skipped, so it is safe
// to run again. The app also converts links on read before this has run.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/dia-diem-maps-link-to-location.mjs
// Apply (saves the collection to backups/ first):
//   node --env-file=.env scripts/migrations/dia-diem-maps-link-to-location.mjs --apply
import { mkdirSync, writeFileSync } from "node:fs"

import { connect, encode } from "./lib-khu-pho.mjs"

const BATCH_SIZE = 400 // Firestore allows at most 500 writes per batch.
const NUMBER = "(-?\\d+(?:\\.\\d+)?)"
const PATTERNS = [
  new RegExp(`[?&](?:query|q|ll)=${NUMBER}(?:%2C|,)${NUMBER}`, "i"),
  new RegExp(`@${NUMBER},${NUMBER}`),
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
]

function coordinatesOf(link) {
  for (const pattern of PATTERNS) {
    const match = String(link).match(pattern)
    if (!match) continue
    const lat = Number(match[1])
    const lng = Number(match[2])
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng }
  }
  return null
}

const db = connect()
const snapshot = await db.collection("dia_diem_nguoi_nuoc_ngoai").get()
const pending = snapshot.docs.filter(
  (doc) => doc.get("linkMaps") && doc.get("viDo") === undefined
)
const convertible = pending.filter((doc) => coordinatesOf(doc.get("linkMaps")))
console.log(
  `dia_diem_nguoi_nuoc_ngoai: ${convertible.length}/${pending.length} links can be converted (${snapshot.size} records)`
)
for (const doc of pending.filter((d) => !convertible.includes(d))) {
  console.log(`  cannot convert ${doc.id}: ${doc.get("linkMaps")}`)
}

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to convert.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/dia-diem-maps-backup-${Date.now()}.json`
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

  for (let i = 0; i < convertible.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const doc of convertible.slice(i, i + BATCH_SIZE)) {
      const { lat, lng } = coordinatesOf(doc.get("linkMaps"))
      // Fails instead of overwriting if the record changed since it was read.
      batch.update(
        doc.ref,
        { viDo: lat, kinhDo: lng },
        { lastUpdateTime: doc.updateTime }
      )
    }
    await batch.commit()
  }
  console.log(`Converted ${convertible.length} records.`)
}
