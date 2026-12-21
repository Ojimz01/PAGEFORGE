const { Router } = require('express')

const router = Router()

router.get('/session', (req, res) => {
  res.json({ user: req.admin })
})

module.exports = router
