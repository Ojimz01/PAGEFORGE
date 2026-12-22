const env = require('../config/env')

const ADMIN_EMAIL = 'ojimadaniel2013@gmail.com'
let joseModule
let remoteJwks

function getBearerToken(req) {
  const authorization = req.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i)
  return match ? match[1] : null
}

function isOwnerPayload(payload) {
  return (
    typeof payload?.email === 'string' &&
    payload.email.trim().toLowerCase() === ADMIN_EMAIL &&
    payload.emailVerified === true
  )
}

async function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store')

  if (!env.isNeonAuthConfigured || !env.NEON_AUTH_ISSUER) {
    return res.status(503).json({ error: 'Admin authentication is not configured.' })
  }

  const token = getBearerToken(req)
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' })
  }

  let jose

  try {
    joseModule = joseModule || import('jose')
    jose = await joseModule
    remoteJwks = remoteJwks || jose.createRemoteJWKSet(new URL(env.NEON_AUTH_JWKS_URL))

    const { payload } = await jose.jwtVerify(token, remoteJwks, {
      algorithms: ['EdDSA'],
      issuer: env.NEON_AUTH_ISSUER,
      audience: env.NEON_AUTH_ISSUER,
    })

    if (!isOwnerPayload(payload)) {
      return res.status(403).json({ error: 'Administrator access is restricted.' })
    }

    req.admin = { id: typeof payload.sub === 'string' ? payload.sub : null, email: ADMIN_EMAIL }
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
module.exports.ADMIN_EMAIL = ADMIN_EMAIL
module.exports.isOwnerPayload = isOwnerPayload

