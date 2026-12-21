const cors = require('cors')
const express = require('express')
const env = require('./config/env')
const requireAdmin = require('./middleware/requireAdmin')
const adminRoutes = require('./routes/admin')
const healthRoutes = require('./routes/health')

function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(cors({ origin: env.corsOrigin }))
  app.use(express.json({ limit: '1mb' }))

  // Preserved from the original backend.
  app.get('/', (req, res) => {
    res.json({ message: 'PAGEFORGE API is running successfully!' })
  })

  app.use('/api', healthRoutes)
  app.use('/api/admin', requireAdmin, adminRoutes)

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  app.use((error, req, res, next) => {
    const isJsonError = error instanceof SyntaxError && 'body' in error
    res.status(isJsonError ? 400 : 500).json({
      error: isJsonError ? 'Invalid JSON body' : 'Internal server error',
    })
  })

  return app
}

module.exports = createApp
