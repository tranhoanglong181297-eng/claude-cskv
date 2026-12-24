// SERVER ONLY — the 6-digit access code of the module: its hash, the failed
// attempts per account and the unlock sessions.
import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto"
import type { NextRequest, NextResponse } from "next/server"

import { fail, type SessionUser } from "@/lib/api/route-helpers"
import { getAdminDb } from "@/lib/firebase/admin"
import {
  isMockDataMode,
  writeAuditLog,
  type Actor,
  type AuditAction,
} from "@/lib/firebase/repository"

import {
  MODULE_LOCKED_STATUS,
  type AccessCodeInfo,
  type UnlockStatus,
} from "./types/access-types"

/** Closed to browsers in firestore.rules. */
const COLLECTION = "nghi_van_access"
export const UNLOCK_COOKIE = "nghi_van_unlock"
/** The cookie is only sent to this module's API. */
export const UNLOCK_COOKIE_PATH = "/api/nghi-van"

const IDLE_MS = 15 * 60 * 1000
const LOCKOUT_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 5
/** Activity is written at most this often. */
const TOUCH_MS = 30 * 1000

type CodeDoc = {
  hash: string
  salt: string
  /** Changes with the code, which ends every unlock session. */
  version: string
  updatedAt: string
  updatedBy: string
  updatedByEmail: string | null
}
type AttemptsDoc = { failed: number; lockedUntil: number }
type SessionDoc = {
  tokenHash: string
  codeVersion: string
  signedInAt: number
  lastActiveAt: number
}

// =====================================================
// Storage
// =====================================================

const globalForAccess = globalThis as typeof globalThis & {
  __cskvMockAccess?: Map<string, object>
}
const mockDocs = () => (globalForAccess.__cskvMockAccess ??= new Map())
const docRef = (id: string) => getAdminDb().collection(COLLECTION).doc(id)

async function read<T extends object>(id: string): Promise<T | null> {
  if (isMockDataMode()) return (mockDocs().get(id) as T | undefined) ?? null
  return ((await docRef(id).get()).data() as T | undefined) ?? null
}

async function write(id: string, data: object): Promise<void> {
  if (isMockDataMode()) mockDocs().set(id, data)
  else await docRef(id).set(data)
}

async function remove(id: string): Promise<void> {
  if (isMockDataMode()) mockDocs().delete(id)
  else await docRef(id).delete()
}

const codeId = "code"
const attemptsId = (uid: string) => `attempts_${uid}`
const sessionId = (uid: string) => `session_${uid}`

function audit(
  action: AuditAction,
  actor: Actor,
  details: Record<string, unknown> | null = null
) {
  return writeAuditLog({
    collection: COLLECTION,
    docId: codeId,
    action,
    before: null,
    after: details,
    userId: actor.uid,
    userEmail: actor.email ?? null,
  })
}

// =====================================================
// Code
// =====================================================

const hashCode = (code: string, salt: string) =>
  scryptSync(code, salt, 32).toString("hex")

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex")

const sameHex = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function getCodeInfo(): Promise<AccessCodeInfo> {
  const code = await read<CodeDoc>(codeId)
  if (!code) return { configured: false }
  return {
    configured: true,
    updatedAt: code.updatedAt,
    updatedBy: code.updatedByEmail ?? code.updatedBy,
  }
}

/** Create or replace the code. Ends every unlock session. */
export async function setCode(value: string, actor: Actor): Promise<void> {
  const existed = Boolean(await read<CodeDoc>(codeId))
  const salt = randomBytes(16).toString("hex")
  const doc: CodeDoc = {
    hash: hashCode(value, salt),
    salt,
    version: randomUUID(),
    updatedAt: new Date().toISOString(),
    updatedBy: actor.uid,
    updatedByEmail: actor.email ?? null,
  }
  await write(codeId, doc)
  await audit(existed ? "update" : "create", actor)
}

// =====================================================
// Unlocking
// =====================================================

/**
 * Count the attempt before the code is checked, in one transaction, so that
 * parallel requests cannot get more than MAX_ATTEMPTS guesses.
 */
async function takeAttempt(uid: string) {
  const compute = (current: AttemptsDoc | null) => {
    const now = Date.now()
    if (current && current.lockedUntil > now) {
      return { allowed: false, next: current }
    }
    // An expired lockout starts a new series.
    const failed = (current && !current.lockedUntil ? current.failed : 0) + 1
    return {
      allowed: true,
      next: {
        failed,
        lockedUntil: failed >= MAX_ATTEMPTS ? now + LOCKOUT_MS : 0,
      },
    }
  }

  const id = attemptsId(uid)
  if (isMockDataMode()) {
    const result = compute((mockDocs().get(id) as AttemptsDoc) ?? null)
    mockDocs().set(id, result.next)
    return result
  }
  return getAdminDb().runTransaction(async (transaction) => {
    const doc = await transaction.get(docRef(id))
    const result = compute((doc.data() as AttemptsDoc | undefined) ?? null)
    if (result.allowed) transaction.set(docRef(id), result.next)
    return result
  })
}

export type UnlockResult =
  | { status: "unlocked"; token: string }
  | { status: "not-configured" }
  | { status: "wrong"; remaining: number }
  | { status: "locked"; lockedUntil: string }

export async function unlock(
  value: string,
  user: SessionUser
): Promise<UnlockResult> {
  const code = await read<CodeDoc>(codeId)
  if (!code) return { status: "not-configured" }

  const actor = { uid: user.id, email: user.email }
  const attempt = await takeAttempt(user.id)
  const { failed, lockedUntil } = attempt.next
  const locked = () => ({
    status: "locked" as const,
    lockedUntil: new Date(lockedUntil).toISOString(),
  })

  if (!attempt.allowed) {
    await audit("unlock_failed", actor, { reason: "locked" })
    return locked()
  }
  if (!sameHex(hashCode(value, code.salt), code.hash)) {
    await audit("unlock_failed", actor, { reason: "wrong_code", attempt: failed })
    return lockedUntil
      ? locked()
      : { status: "wrong", remaining: MAX_ATTEMPTS - failed }
  }

  await remove(attemptsId(user.id))
  const token = randomBytes(32).toString("hex")
  const session: SessionDoc = {
    tokenHash: hashToken(token),
    codeVersion: code.version,
    signedInAt: user.signedInAt ?? 0,
    lastActiveAt: Date.now(),
  }
  await write(sessionId(user.id), session)
  return { status: "unlocked", token }
}

/**
 * Whether this request carries a valid unlock of this login.
 * `touch` counts it as activity, restarting the idle time.
 */
export async function hasUnlock(
  request: NextRequest,
  user: SessionUser,
  { touch = true } = {}
): Promise<boolean> {
  const token = request.cookies.get(UNLOCK_COOKIE)?.value
  if (!token) return false
  const [session, code] = await Promise.all([
    read<SessionDoc>(sessionId(user.id)),
    read<CodeDoc>(codeId),
  ])
  const now = Date.now()
  if (
    !session ||
    !code ||
    !sameHex(hashToken(token), session.tokenHash) ||
    session.codeVersion !== code.version ||
    session.signedInAt !== (user.signedInAt ?? 0) ||
    now - session.lastActiveAt > IDLE_MS
  ) {
    return false
  }
  if (touch && now - session.lastActiveAt > TOUCH_MS) {
    await write(sessionId(user.id), { ...session, lastActiveAt: now })
  }
  return true
}

export async function getUnlockStatus(
  request: NextRequest,
  user: SessionUser
): Promise<UnlockStatus> {
  const [unlocked, code, attempts] = await Promise.all([
    hasUnlock(request, user, { touch: false }),
    read<CodeDoc>(codeId),
    read<AttemptsDoc>(attemptsId(user.id)),
  ])
  return {
    unlocked,
    configured: Boolean(code),
    ...(attempts && attempts.lockedUntil > Date.now()
      ? { lockedUntil: new Date(attempts.lockedUntil).toISOString() }
      : {}),
  }
}

/** End the unlock session of an account (leaving the module, logging out). */
export async function revokeUnlock(uid: string): Promise<void> {
  await remove(sessionId(uid))
}

export const lockedResponse = () =>
  fail("Mục này đang khóa. Vui lòng nhập mã truy cập.", MODULE_LOCKED_STATUS)

/** `guard` of every route that reads or writes the module's data. */
export async function requireUnlock(
  request: NextRequest,
  user: SessionUser
): Promise<NextResponse | null> {
  return (await hasUnlock(request, user)) ? null : lockedResponse()
}
