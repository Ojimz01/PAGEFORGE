const { Router } = require('express')
const { checkDatabaseHealth } = require('../db/health')

const router = Router()

router.get('/health', async (req, res) => {
  const database = await checkDatabaseHealth()
  const healthy = database.status === 'healthy'

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    backend: 'running',
    database,
    timestamp: new Date().toISOString(),
  })
})

module.exports = router
