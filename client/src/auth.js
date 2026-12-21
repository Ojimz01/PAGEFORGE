import { createAuthClient } from '@neon/auth'
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters'

export const ADMIN_EMAIL = 'ojimadaniel2013@gmail.com'

const authUrl = import.meta.env.VITE_NEON_AUTH_URL?.trim()

export const authClient = authUrl
  ? createAuthClient(authUrl, {
      adapter: BetterAuthReactAdapter({
        fetchOptions: { credentials: 'include' },
      }),
    })
  : null

export function isAdminUser(user) {
  return (
    typeof user?.email === 'string' &&
    user.email.trim().toLowerCase() === ADMIN_EMAIL &&
    user.emailVerified === true
  )
}
