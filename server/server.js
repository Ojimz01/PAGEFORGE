const createApp = require('./src/app')
const env = require('./src/config/env')

const app = createApp()

app.listen(env.PORT, () => {
  console.log(`PAGEFORGE server running on port ${env.PORT}`)

  if (!env.isDatabaseConfigured) {
    console.warn('DATABASE_URL is not set. /api/health will report the database as not configured.')
  }
})
