const path = require('path')
const dotenv = require('dotenv')

// Backend environment lives beside this server package. On hosted Node
// providers the same values are supplied as dashboard environment variables.
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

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

const isProduction = NODE_ENV === 'production'
const isDatabaseConfigured = Boolean(DATABASE_URL)

const env = {
  NODE_ENV,
  PORT,
  DATABASE_URL,
  CLIENT_ORIGIN,
  isProduction,
  isDatabaseConfigured,
  // In production, an unset CLIENT_ORIGIN means no cross-origin browser access
  // is allowed. Development reflects the request origin without hardcoding it.
  corsOrigin: CLIENT_ORIGIN || (isProduction ? false : true),
}

module.exports = env
