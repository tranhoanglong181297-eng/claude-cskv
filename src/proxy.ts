import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import NextAuth from "next-auth"

import { authConfig } from "./auth.config"
import { hasAdminAccess } from "./lib/auth/permissions"

// Use a lightweight NextAuth instance in the proxy (middleware).
// Do NOT import "./auth" here: it pulls in firebase-admin (via
// lib/auth/user-access), which fails to load in the middleware runtime
// (ERR_REQUIRE_ESM from jwks-rsa -> jose).
const { auth } = NextAuth(authConfig)

export async function proxy(request: NextRequest) {
  const isApiRoute = request.nextUrl.pathname.startsWith("/api/")

  // API routes enforce their own authorization rules.
  if (isApiRoute) {
    return NextResponse.next()
  }

  const session = await auth()

  const isLoggedIn = !!session?.user
  const isAuthPage =
    request.nextUrl.pathname.startsWith("/sign-in") ||
    request.nextUrl.pathname.startsWith("/forgot-password")

  if (isAuthPage) {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }
    return NextResponse.next()
  }

  // For all other pages (including / and dashboard pages), require login
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/sign-in", request.url))
  }

  if (
    request.nextUrl.pathname.startsWith("/admin") &&
    !hasAdminAccess(session.user)
  ) {
    return NextResponse.redirect(new URL("/errors/forbidden", request.url))
  }

  return NextResponse.next()
}

export const config = {
  // /api/nghi-van, /api/pandora and /api/ca-nhan are left out: API routes check access
  // themselves, and the proxy would cut request bodies (several photos or
  // files) off at 10 MB.
  matcher: ["/((?!api/auth|api/nghi-van|api/pandora|api/ca-nhan|_next/static|_next/image|favicon.ico).*)", "/"],
}
