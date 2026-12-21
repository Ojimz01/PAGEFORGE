const { neon } = require('@neondatabase/serverless')
const { drizzle } = require('drizzle-orm/neon-http')

const env = require('../config/env')
const schema = require('./schema')

let sql = null
let db = null

if (env.isDatabaseConfigured) {
  sql = neon(env.DATABASE_URL)
  db = drizzle(sql, { schema })
}

/**
 * Returns the Drizzle client, or null when DATABASE_URL is not configured.
 * Stage 3+ route modules should handle the null case explicitly rather than
 * failing at import time.
 */
function getDb() {
  return db
}

module.exports = {
  db,
  getDb,
  isConfigured: env.isDatabaseConfigured,
  sql,
}
