import NextAuth, { type DefaultSession } from "next-auth"
import { type JWT } from "next-auth/jwt"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      roles: string[]
      isAdmin: boolean
    } & DefaultSession["user"]
  }

  interface User {
    id?: string
    roles?: string[]
    isAdmin?: boolean
    signedInAt?: number
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string
    signedInAt?: number
    roles?: string[]
    isAdmin?: boolean
  }
}
