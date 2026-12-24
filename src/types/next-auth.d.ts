import { type DefaultSession } from "next-auth"
// Loads the module so the declaration below augments it.
import "next-auth/jwt"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      roles: string[]
      isAdmin: boolean
      signedInAt?: number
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
