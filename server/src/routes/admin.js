const { Router } = require('express')
const { ensureOwnerProfile } = require('../db/owner')
const { adminRouter } = require('./cms')

const router = Router()

router.get('/session', (req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ user: req.admin })
})

// CMS routes are mounted behind requireAdmin in app.js. Every CMS handler also
// resolves the owner profile from the database and scopes queries to that owner.
router.use('/', adminRouter)

module.exports = router
