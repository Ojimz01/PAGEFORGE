const path = require('path')
const dotenv = require('dotenv')

// Hosted providers supply these values as dashboard environment variables.
// Locally, prefer server/.env; `neon init` writes pulled credentials to the
// repository-root .env.local, which is used as a fallback. dotenv never
// overrides values that are already present in process.env.
const serverDir = path.resolve(__dirname, '../..')
const repoRoot = path.resolve(serverDir, '..')

dotenv.config({ path: path.join(serverDir, '.env') })
dotenv.config({ path: path.join(repoRoot, '.env.local') })

const NODE_ENV = process.env.NODE_ENV || 'development'
const allowedEnvironments = ['development', 'test', 'production']

if (!allowedEnvironments.includes(NODE_ENV)) {
  throw new Error(`Invalid NODE_ENV "${NODE_ENV}". Expected development, test or production.`)
}

const rawPort = process.env.PORT || '5000'
const PORT = Number(rawPort)

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`)
}

const DATABASE_URL = process.env.DATABASE_URL ? process.env.DATABASE_URL.trim() : null

if (DATABASE_URL) {
  try {
    const parsed = new URL(DATABASE_URL)
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol')
    }
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection string.')
  }
}

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.trim() : null
const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL
  ? process.env.NEON_AUTH_BASE_URL.trim()
  : null
const NEON_AUTH_JWKS_URL = process.env.NEON_AUTH_JWKS_URL
  ? process.env.NEON_AUTH_JWKS_URL.trim()
  : null
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID ? process.env.AWS_ACCESS_KEY_ID.trim() : null
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY
  ? process.env.AWS_SECRET_ACCESS_KEY.trim()
  : null
const AWS_ENDPOINT_URL_S3 = process.env.AWS_ENDPOINT_URL_S3
  ? process.env.AWS_ENDPOINT_URL_S3.trim()
  : null
const AWS_REGION = process.env.AWS_REGION ? process.env.AWS_REGION.trim() : null
const STORAGE_BUCKET = process.env.STORAGE_BUCKET ? process.env.STORAGE_BUCKET.trim() : 'uploads'

if (CLIENT_ORIGIN) {
  try {
    const parsed = new URL(CLIENT_ORIGIN)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol')
    }
  } catch {
    throw new Error('CLIENT_ORIGIN must be a valid http(s) URL.')
  }
}

for (const [name, value] of [
  ['NEON_AUTH_BASE_URL', NEON_AUTH_BASE_URL],
  ['NEON_AUTH_JWKS_URL', NEON_AUTH_JWKS_URL],
  ['AWS_ENDPOINT_URL_S3', AWS_ENDPOINT_URL_S3],
]) {
  if (!value) continue

  try {
    const parsed = new URL(value)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol')
    }
  } catch {
    throw new Error(`${name} must be a valid http(s) URL.`)
  }
}

if (Boolean(NEON_AUTH_BASE_URL) !== Boolean(NEON_AUTH_JWKS_URL)) {
  throw new Error('NEON_AUTH_BASE_URL and NEON_AUTH_JWKS_URL must be configured together.')
}

if (Boolean(AWS_ACCESS_KEY_ID) !== Boolean(AWS_SECRET_ACCESS_KEY)) {
  throw new Error('AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY must be configured together.')
}

const isProduction = NODE_ENV === 'production'
const isDatabaseConfigured = Boolean(DATABASE_URL)
const isNeonAuthConfigured = Boolean(NEON_AUTH_BASE_URL && NEON_AUTH_JWKS_URL)
const isStorageConfigured = Boolean(
  AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY && AWS_ENDPOINT_URL_S3 && AWS_REGION,
)

const env = {
  NODE_ENV,
  PORT,
  DATABASE_URL,
  CLIENT_ORIGIN,
  NEON_AUTH_BASE_URL,
  NEON_AUTH_JWKS_URL,
  NEON_AUTH_ISSUER: NEON_AUTH_BASE_URL ? new URL(NEON_AUTH_BASE_URL).origin : null,
  AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY,
  AWS_ENDPOINT_URL_S3,
  AWS_REGION,
  STORAGE_BUCKET,
  isProduction,
  isDatabaseConfigured,
  isNeonAuthConfigured,
  isStorageConfigured,
  // In production, an unset CLIENT_ORIGIN means no cross-origin browser access
  // is allowed. Development reflects the request origin without hardcoding it.
  corsOrigin: CLIENT_ORIGIN || (isProduction ? false : true),
}

module.exports = env
