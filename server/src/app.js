const cors = require('cors')
const express = require('express')
const env = require('./config/env')
const requireAdmin = require('./middleware/requireAdmin')
const adminRoutes = require('./routes/admin')
const healthRoutes = require('./routes/health')
const { publicRouter } = require('./routes/cms')
const { HttpError } = require('./lib/validation')

function createAdminRateLimit({ windowMs = 60_000, max = 60 } = {}) {
  const hits = new Map()

  return function adminRateLimit(req, res, next) {
    const now = Date.now()
    const key = req.ip || req.socket?.remoteAddress || 'unknown'
    const entry = hits.get(key)

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      return next()
    }

    entry.count += 1
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)))
      return res.status(429).json({ error: 'Too many requests. Please try again later.' })
    }

    return next()
  }
}

function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(cors({ origin: env.corsOrigin, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] }))
  app.use(express.json({ limit: '1mb' }))

  // Preserved from the original backend.
  app.get('/', (req, res) => {
    res.json({ message: 'PAGEFORGE API is running successfully!' })
  })

  app.use('/api', healthRoutes)
  app.use('/api/public', publicRouter)
  app.use('/api/admin', createAdminRateLimit(), requireAdmin, adminRoutes)

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  app.use((error, req, res, next) => {
    const isJsonError = error instanceof SyntaxError && 'body' in error
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message })
    }
    if (!isJsonError) {
      console.error('Unhandled API error:', error)
    }
    return res.status(isJsonError ? 400 : 500).json({
      error: isJsonError ? 'Invalid JSON body' : 'Internal server error',
    })
  })

  return app
}

module.exports = createApp
