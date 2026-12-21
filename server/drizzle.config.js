const { defineConfig } = require('drizzle-kit')

// Loads and validates server/.env before Drizzle reads the connection string.
require('./src/config/env')

module.exports = defineConfig({
  dialect: 'postgresql',
  schema: './src/db/*.js',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL || '',
  },
  strict: true,
  verbose: true,
})
