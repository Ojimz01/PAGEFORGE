const env = require('../config/env')

const ADMIN_EMAIL = 'ojimadaniel2013@gmail.com'
let joseModule
let remoteJwks

async function requireAdmin(req, res, next) {
  if (!env.isNeonAuthConfigured || !env.NEON_AUTH_ISSUER) {
    return res.status(503).json({ error: 'Admin authentication is not configured.' })
  }

  const authorization = req.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i)

  if (!match) {
    return res.status(401).json({ error: 'Authentication required.' })
  }

  let jose

  try {
    joseModule = joseModule || import('jose')
    jose = await joseModule
    remoteJwks = remoteJwks || jose.createRemoteJWKSet(new URL(env.NEON_AUTH_JWKS_URL))

    const { payload } = await jose.jwtVerify(match[1], remoteJwks, {
      algorithms: ['EdDSA'],
      issuer: env.NEON_AUTH_ISSUER,
      audience: env.NEON_AUTH_ISSUER,
    })

    if (typeof payload.email !== 'string' || payload.email.trim().toLowerCase() !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Administrator access is restricted.' })
    }

    if (payload.emailVerified !== true) {
      return res.status(403).json({ error: 'A verified administrator email is required.' })
    }

    req.admin = { id: payload.sub, email: ADMIN_EMAIL }
    return next()
  } catch (error) {
    if (
      jose &&
      (error instanceof jose.errors.JWKSTimeout || error instanceof jose.errors.JWKSInvalid)
    ) {
      console.error('Neon Auth signing keys could not be loaded.', error)
      return res.status(503).json({ error: 'Authentication service is temporarily unavailable.' })
    }

    if (jose && error instanceof jose.errors.JOSEError) {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' })
    }

    console.error('Admin token verification failed unexpectedly.', error)
    return res.status(503).json({ error: 'Authentication service is temporarily unavailable.' })
  }
}

module.exports = requireAdmin
