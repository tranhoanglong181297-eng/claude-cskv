// Migration: `loaiNganhAntt` of co_so_kinh_doanh becomes a list of industries
// (["massage", "karaoke"]) and `coQuanQuanLy` ("CAP" | "PC06" | null) is added.
// - Old single string: cam_do, luu_tru, massage keep their meaning;
//   karaoke_vu_truong -> karaoke. The agency is unknown (null): the user must
//   pick it on the next edit (the form refuses to save without it).
// - khi_xang_dau / khac have no equivalent among the six industries: the list
//   stays empty and the record is reported, to be fixed by hand.
// - Interim per-industry list `nganhNgheAntt` ([{ loaiNganhNghe, coQuanQuanLy }]):
//   converted to the list; the agency is kept when all entries agree. The
//   interim field is then deleted.
// Records whose `loaiNganhAntt` is already an array are skipped, so it is safe
// to run again.
//
// Preview (reads only):
//   node --env-file=.env scripts/migrations/migrate-nganh-nghe-antt.mjs
// Apply (saves the collection to backups/ first):
//   node --env-file=.env scripts/migrations/migrate-nganh-nghe-antt.mjs --apply
import { FieldValue } from "firebase-admin/firestore"
import { mkdirSync, writeFileSync } from "node:fs"

import { connect, encode } from "./lib-khu-pho.mjs"

const COLLECTION = "co_so_kinh_doanh"
const MAP = {
  cam_do: "cam_do",
  karaoke_vu_truong: "karaoke",
  luu_tru: "luu_tru",
  massage: "massage",
}
const BATCH_SIZE = 400

const db = connect()
const snapshot = await db.collection(COLLECTION).get()
const pending = snapshot.docs.filter(
  (doc) => !Array.isArray(doc.get("loaiNganhAntt"))
)
const plan = pending.map((doc) => {
  const legacy = doc.get("loaiNganhAntt")
  const pairs = doc.get("nganhNgheAntt")
  let list = []
  let agency = doc.get("coQuanQuanLy") ?? null
  if (Array.isArray(pairs) && pairs.length) {
    list = pairs.map((p) => p.loaiNganhNghe)
    const agencies = new Set(pairs.map((p) => p.coQuanQuanLy).filter(Boolean))
    if (!agency && agencies.size === 1) agency = [...agencies][0]
  } else if (legacy && MAP[legacy]) {
    list = [MAP[legacy]]
  }
  return { doc, legacy, list, agency, hadPairs: pairs !== undefined }
})
const unmapped = plan.filter((p) => p.legacy && p.list.length === 0)
console.log(`${COLLECTION}: ${pending.length}/${snapshot.size} to migrate`)
for (const { doc, legacy } of unmapped) {
  console.log(`  needs manual choice: ${doc.id} (old value "${legacy}")`)
}

if (!process.argv.includes("--apply")) {
  console.log("Preview only. Run again with --apply to migrate.")
} else {
  mkdirSync("backups", { recursive: true })
  const backup = `backups/nganh-nghe-antt-backup-${Date.now()}.json`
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

  for (let i = 0; i < plan.length; i += BATCH_SIZE) {
    const batch = db.batch()
    for (const { doc, list, agency, hadPairs } of plan.slice(i, i + BATCH_SIZE)) {
      // Fails instead of overwriting if the record changed since it was read.
      batch.update(
        doc.ref,
        {
          loaiNganhAntt: list,
          coQuanQuanLy: agency,
          ...(hadPairs ? { nganhNgheAntt: FieldValue.delete() } : {}),
        },
        { lastUpdateTime: doc.updateTime }
      )
    }
    await batch.commit()
  }
  console.log(`Updated ${plan.length} records.`)
}
