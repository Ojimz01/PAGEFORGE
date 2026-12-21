const env = require('../config/env')
const { sql } = require('./client')

/**
 * Performs a minimal `SELECT 1` check. The returned object deliberately omits
 * connection strings, server versions and raw driver errors.
 */
async function checkDatabaseHealth() {
  if (!env.isDatabaseConfigured || !sql) {
    return {
      status: 'not_configured',
      message: 'DATABASE_URL is not configured.',
    }
  }

  try {
    const result = await sql`SELECT 1 AS ok`
    const value = result?.[0]?.ok

    if (value === 1 || value === true || value === '1') {
      return { status: 'healthy' }
    }

    return {
      status: 'unhealthy',
      message: 'Database returned an unexpected health response.',
    }
  } catch {
    return {
      status: 'unhealthy',
      message: 'Database connection could not be established.',
    }
  }
}

module.exports = { checkDatabaseHealth }
