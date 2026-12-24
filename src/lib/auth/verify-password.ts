/** Server only. Check an account's password with Firebase Auth. */
export async function verifyPassword(
  uid: string,
  email: string,
  password: string
): Promise<boolean> {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: false }),
      cache: "no-store",
    }
  )
  if (!response.ok) return false
  const { localId } = (await response.json()) as { localId?: string }
  return localId === uid
}
