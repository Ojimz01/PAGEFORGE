import { createAuthClient } from '@neon/auth'
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters'

export const ADMIN_EMAIL = 'ojimadaniel2013@gmail.com'

function resolveAuthUrl(value) {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) {
    return { url: null, error: 'Missing VITE_NEON_AUTH_URL.' }
  }

  // Defensive: accept only a direct http(s) URL value, not an env-file line.
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(raw) || /\s/.test(raw)) {
    return { url: null, error: 'VITE_NEON_AUTH_URL must be the auth URL value only.' }
  }

  try {
    const parsed = new URL(raw)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { url: null, error: 'VITE_NEON_AUTH_URL must be an http(s) URL.' }
    }
  } catch {
    return { url: null, error: 'VITE_NEON_AUTH_URL is not a valid URL.' }
  }

  return { url: raw, error: null }
}

const authConfig = resolveAuthUrl(import.meta.env.VITE_NEON_AUTH_URL)

function createClient() {
  if (!authConfig.url) return null
  try {
    return createAuthClient(authConfig.url, {
      adapter: BetterAuthReactAdapter({
        fetchOptions: { credentials: 'include' },
      }),
    })
  } catch (error) {
    console.error('PAGEFORGE auth client could not be initialized.', error)
    return null
  }
}

export const authClient = createClient()
export const authConfigError = authClient ? null : authConfig.error || 'Auth client unavailable.'

export function isAdminUser(user) {
  return (
    typeof user?.email === 'string' &&
    user.email.trim().toLowerCase() === ADMIN_EMAIL &&
    user.emailVerified === true
  )
}
